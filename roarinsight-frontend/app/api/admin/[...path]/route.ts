import { NextRequest, NextResponse } from "next/server";

const API_BASE =
  process.env.NEXT_PUBLIC_ROARINSIGHT_API_URL?.replace(/\/+$/, "") ??
  "http://localhost:3000/api/v1";
const ACCESS_COOKIE = "roar_admin_access";
const REFRESH_COOKIE = "roar_admin_refresh";
const REFRESH_COOKIE_MAX_AGE = 7 * 24 * 60 * 60;
const ACCESS_COOKIE_MAX_AGE = 15 * 60;

type TokenPair = {
  accessToken: string;
  refreshToken: string;
};

type RouteContext = {
  params: Promise<{ path: string[] }>;
};

function isTokenPair(value: unknown): value is TokenPair {
  if (!value || typeof value !== "object") return false;
  const tokens = value as Record<string, unknown>;
  return (
    typeof tokens.accessToken === "string" &&
    typeof tokens.refreshToken === "string"
  );
}

function cookieOptions(maxAge: number) {
  return {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "strict" as const,
    path: "/api/admin",
    maxAge,
  };
}

function tokenCookieMaxAge(token: string, fallback: number): number {
  try {
    const encodedPayload = token.split(".")[1]?.replace(/-/g, "+").replace(/_/g, "/");
    if (!encodedPayload) return fallback;
    const paddedPayload = encodedPayload.padEnd(Math.ceil(encodedPayload.length / 4) * 4, "=");
    const payload = JSON.parse(atob(paddedPayload)) as { exp?: unknown };
    if (typeof payload.exp !== "number") return fallback;
    return Math.max(0, Math.floor(payload.exp - Date.now() / 1000));
  } catch {
    return fallback;
  }
}

function clearAuthCookies(response: NextResponse) {
  response.headers.set("Cache-Control", "no-store");
  response.cookies.set(ACCESS_COOKIE, "", { ...cookieOptions(0), maxAge: 0 });
  response.cookies.set(REFRESH_COOKIE, "", { ...cookieOptions(0), maxAge: 0 });
  return response;
}

function setAuthCookies(response: NextResponse, tokens: TokenPair) {
  response.headers.set("Cache-Control", "no-store");
  response.cookies.set(
    ACCESS_COOKIE,
    tokens.accessToken,
    cookieOptions(tokenCookieMaxAge(tokens.accessToken, ACCESS_COOKIE_MAX_AGE)),
  );
  response.cookies.set(
    REFRESH_COOKIE,
    tokens.refreshToken,
    cookieOptions(tokenCookieMaxAge(tokens.refreshToken, REFRESH_COOKIE_MAX_AGE)),
  );
  return response;
}

function sameOrigin(request: NextRequest): boolean {
  return request.headers.get("origin") === request.nextUrl.origin;
}

async function readJson(response: Response): Promise<Record<string, unknown>> {
  const text = await response.text();
  if (!text) return {};
  try {
    const result: unknown = JSON.parse(text);
    return result && typeof result === "object"
      ? (result as Record<string, unknown>)
      : { message: "The API returned an invalid response." };
  } catch {
    return { message: "The API returned an invalid response." };
  }
}

async function refreshTokens(refreshToken: string): Promise<TokenPair | null> {
  const response = await fetch(`${API_BASE}/auth/refresh`, {
    method: "POST",
    headers: { Authorization: `Bearer ${refreshToken}` },
    cache: "no-store",
  });
  if (!response.ok) return null;
  const payload = await readJson(response);
  return isTokenPair(payload) ? payload : null;
}

function isAllowedRoute(method: string, route: string): boolean {
  const exactGetRoutes = new Set([
    "auth/me",
    "operations/analytics/summary",
    "operations/analytics/catalog",
    "operations/analytics/traffic",
    "operations/audit-logs",
    "commerce/quotes",
    "inquiries",
    "commerce/orders",
    "commerce/invoices",
    "commerce/payments",
    "commerce/management/payment-providers",
    "commerce/management/products",
    "commerce/management/coupons",
    "commerce/management/subscriptions",
    "catalog/management/professional-services",
    "catalog/management/solutions",
    "catalog/management/features",
    "content/management/services",
    "content/management/projects",
    "learning/management/courses",
    "users",
    "users/rbac/roles",
    "users/rbac/permissions",
    "support/management/billing",
    "support/management/plans",
    "support/management/credit-packages",
  ]);
  if (method === "GET") {
    return (
      exactGetRoutes.has(route) ||
      /^commerce\/management\/products\/[A-Za-z0-9_-]+\/files$/.test(route)
    );
  }
  if (method === "PATCH") {
    return (
      /^(commerce\/quotes|inquiries|commerce\/orders)\/[A-Za-z0-9_-]+$/.test(
        route,
      ) ||
      /^commerce\/payments\/[A-Za-z0-9_-]+\/verify-manual$/.test(route) ||
      route === "commerce/management/payment-providers" ||
      route === "support/management/billing" ||
      /^support\/management\/(credit-packages|plans)\/[A-Za-z0-9_-]+$/.test(route) ||
      /^commerce\/management\/coupons\/[A-Za-z0-9_-]+$/.test(route) ||
      /^users\/[A-Za-z0-9_-]+\/(status|roles)$/.test(route) ||
      /^users\/rbac\/roles\/[A-Za-z0-9_-]+\/permissions$/.test(route) ||
      /^content\/projects\/[A-Za-z0-9_-]+$/.test(route) ||
      /^(commerce\/management\/products|catalog\/management\/professional-services|catalog\/management\/solutions|catalog\/management\/features|content\/management\/services|learning\/management\/courses)\/[A-Za-z0-9_-]+$/.test(
        route,
      )
    );
  }
  if (method === "POST") {
    return (
      /^commerce\/quotes\/[A-Za-z0-9_-]+\/accept$/.test(route) ||
      /^commerce\/invoices\/[A-Za-z0-9_-]+\/payment-link$/.test(route) ||
      /^commerce\/payments\/[A-Za-z0-9_-]+\/refund$/.test(route) ||
      /^commerce\/management\/products\/[A-Za-z0-9_-]+\/files\/upload-url$/.test(
        route,
      ) ||
      /^commerce\/management\/products\/[A-Za-z0-9_-]+\/files$/.test(route) ||
      /^learning\/lessons\/[A-Za-z0-9_-]+\/video\/upload-url$/.test(route) ||
      new Set([
        "commerce/management/products",
        "commerce/management/coupons",
        "catalog/management/professional-services",
        "catalog/management/solutions",
        "catalog/management/features",
        "catalog/features",
        "content/management/services",
        "content/projects",
        "learning/management/courses",
        "users/rbac/roles",
      ]).has(route)
    );
  }
  if (method === "DELETE") {
    return (
      /^commerce\/management\/products\/[A-Za-z0-9_-]+\/files\/[A-Za-z0-9_-]+$/.test(
        route,
      ) ||
      /^commerce\/management\/coupons\/[A-Za-z0-9_-]+$/.test(route) ||
      /^content\/projects\/[A-Za-z0-9_-]+$/.test(route) ||
      /^(commerce\/management\/products|catalog\/management\/professional-services|catalog\/management\/solutions|catalog\/management\/features|content\/management\/services|learning\/management\/courses)\/[A-Za-z0-9_-]+$/.test(
        route,
      )
    );
  }
  return false;
}

async function login(request: NextRequest) {
  if (!sameOrigin(request)) {
    return NextResponse.json({ message: "Forbidden." }, { status: 403 });
  }

  let credentials: unknown;
  try {
    credentials = await request.json();
  } catch {
    return NextResponse.json({ message: "Invalid login request." }, { status: 400 });
  }
  if (
    !credentials ||
    typeof credentials !== "object" ||
    typeof (credentials as Record<string, unknown>).identifier !== "string" ||
    typeof (credentials as Record<string, unknown>).password !== "string"
  ) {
    return NextResponse.json({ message: "Enter your email and password." }, { status: 400 });
  }

  let upstream: Response;
  try {
    upstream = await fetch(`${API_BASE}/auth/login`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(credentials),
      cache: "no-store",
    });
  } catch {
    return NextResponse.json(
      { message: "The account service is unavailable." },
      { status: 503 },
    );
  }

  const payload = await readJson(upstream);
  const tokens = payload.tokens;
  const user = payload.user as
    | { roles?: unknown; id?: unknown; email?: unknown; username?: unknown }
    | undefined;
  const roles = Array.isArray(user?.roles) ? user.roles : [];
  const canManagePortal = roles.some(
    (role) => role === "ADMIN" || role === "SUPER_ADMIN" || role === "MANAGER",
  );

  if (!upstream.ok) {
    return NextResponse.json(payload, { status: upstream.status });
  }
  if (!user || !canManagePortal || !isTokenPair(tokens)) {
    if (isTokenPair(tokens)) {
      await fetch(`${API_BASE}/auth/logout`, {
        method: "POST",
        headers: { Authorization: `Bearer ${tokens.accessToken}` },
        cache: "no-store",
      });
    }
    return NextResponse.json(
      { message: "This account does not have owner, administrator, or manager access." },
      { status: 403 },
    );
  }

  const response = NextResponse.json({
    user: {
      id: user.id,
      email: user.email,
      username: user.username,
      roles,
    },
  });
  return setAuthCookies(response, tokens);
}

async function proxy(
  request: NextRequest,
  route: string,
  method: string,
): Promise<NextResponse> {
  if (!isAllowedRoute(method, route)) {
    return NextResponse.json({ message: "Not found." }, { status: 404 });
  }
  if (method !== "GET" && !sameOrigin(request)) {
    return NextResponse.json({ message: "Forbidden." }, { status: 403 });
  }

  let accessToken = request.cookies.get(ACCESS_COOKIE)?.value;
  const refreshToken = request.cookies.get(REFRESH_COOKIE)?.value;
  let rotatedTokens: TokenPair | null = null;
  const apiPath = route
    .split("/")
    .map(encodeURIComponent)
    .join("/");
  const query = request.nextUrl.search;
  const body =
    method === "GET" || method === "DELETE" ? undefined : await request.text();

  const send = (token: string) =>
    fetch(`${API_BASE}/${apiPath}${query}`, {
      method,
      headers: {
        Authorization: `Bearer ${token}`,
        ...(body ? { "Content-Type": "application/json" } : {}),
      },
      body,
      cache: "no-store",
    });

  if (!accessToken && refreshToken) {
    rotatedTokens = await refreshTokens(refreshToken);
    accessToken = rotatedTokens?.accessToken;
  }
  if (!accessToken) {
    return clearAuthCookies(
      NextResponse.json({ message: "Please sign in again." }, { status: 401 }),
    );
  }

  let upstream: Response;
  try {
    upstream = await send(accessToken);
    if (upstream.status === 401 && refreshToken) {
      rotatedTokens = await refreshTokens(refreshToken);
      if (rotatedTokens) {
        upstream = await send(rotatedTokens.accessToken);
      }
    }
  } catch {
    return NextResponse.json(
      { message: "The account service is unavailable." },
      { status: 503 },
    );
  }

  const response = new NextResponse(upstream.body, {
    status: upstream.status,
    headers: {
      "Content-Type":
        upstream.headers.get("Content-Type") ?? "application/json",
      "Cache-Control": "no-store",
    },
  });
  if (rotatedTokens) setAuthCookies(response, rotatedTokens);
  if (upstream.status === 401) clearAuthCookies(response);
  return response;
}

async function session(request: NextRequest) {
  const response = await proxy(request, "auth/me", "GET");
  if (response.status === 401) {
    const result = NextResponse.json(
      { user: null },
      { headers: { "Cache-Control": "no-store" } },
    );
    for (const cookie of response.cookies.getAll()) {
      result.cookies.set(cookie);
    }
    return result;
  }
  if (!response.ok) return response;

  let payload: Record<string, unknown>;
  try {
    payload = (await response.clone().json()) as Record<string, unknown>;
  } catch {
    return clearAuthCookies(
      NextResponse.json(
        { message: "Could not verify the administrator session." },
        { status: 502 },
      ),
    );
  }
  const roles = Array.isArray(payload.roles) ? payload.roles : [];
  if (
    !roles.some(
      (role) => role === "ADMIN" || role === "SUPER_ADMIN" || role === "MANAGER",
    )
  ) {
    return clearAuthCookies(
      NextResponse.json(
        { message: "Owner, administrator, or manager access is required." },
        { status: 403 },
      ),
    );
  }

  const result = NextResponse.json({ user: payload });
  for (const cookie of response.cookies.getAll()) {
    result.cookies.set(cookie);
  }
  return result;
}

async function handle(request: NextRequest, context: RouteContext) {
  const { path } = await context.params;
  const route = path.join("/");

  if (route === "login" && request.method === "POST") {
    return login(request);
  }

  if (route === "logout" && request.method === "POST") {
    if (!sameOrigin(request)) {
      return NextResponse.json({ message: "Forbidden." }, { status: 403 });
    }
    const accessToken = request.cookies.get(ACCESS_COOKIE)?.value;
    const refreshToken = request.cookies.get(REFRESH_COOKIE)?.value;
    let serverSessionRevoked = false;
    if (accessToken) {
      try {
        let response = await fetch(`${API_BASE}/auth/logout`, {
          method: "POST",
          headers: { Authorization: `Bearer ${accessToken}` },
          cache: "no-store",
        });
        if (response.status === 401 && refreshToken) {
          const tokens = await refreshTokens(refreshToken);
          if (tokens) {
            response = await fetch(`${API_BASE}/auth/logout`, {
              method: "POST",
              headers: { Authorization: `Bearer ${tokens.accessToken}` },
              cache: "no-store",
            });
          }
        }
        serverSessionRevoked = response.ok;
      } catch {
        serverSessionRevoked = false;
      }
    }
    return clearAuthCookies(
      NextResponse.json({ ok: true, serverSessionRevoked }),
    );
  }

  if (route === "session" && request.method === "GET") {
    return session(request);
  }

  return proxy(request, route, request.method);
}

export async function GET(request: NextRequest, context: RouteContext) {
  return handle(request, context);
}

export async function POST(request: NextRequest, context: RouteContext) {
  return handle(request, context);
}

export async function PATCH(request: NextRequest, context: RouteContext) {
  return handle(request, context);
}

export async function DELETE(request: NextRequest, context: RouteContext) {
  return handle(request, context);
}
