import { NextRequest, NextResponse } from "next/server";

const API_BASE =
  process.env.NEXT_PUBLIC_ROARINSIGHT_API_URL?.replace(/\/+$/, "") ??
  "http://localhost:3000/api/v1";
const ACCESS_COOKIE = "roar_customer_access";
const REFRESH_COOKIE = "roar_customer_refresh";
const REFRESH_COOKIE_MAX_AGE = 7 * 24 * 60 * 60;
const ACCESS_COOKIE_MAX_AGE = 15 * 60;
const MAX_BODY_LENGTH = 16_384;
const MAX_CONTENT_BODY_LENGTH = 262_144;

type TokenPair = {
  accessToken: string;
  refreshToken: string;
};

type RouteContext = {
  params: Promise<{ path: string[] }>;
};

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isTokenPair(value: unknown): value is TokenPair {
  if (!isRecord(value)) return false;
  return (
    typeof value.accessToken === "string" &&
    typeof value.refreshToken === "string"
  );
}

function safeUser(value: unknown): Record<string, unknown> | null {
  if (
    !isRecord(value) ||
    typeof value.id !== "string" ||
    typeof value.email !== "string" ||
    typeof value.username !== "string"
  ) {
    return null;
  }
  const user: Record<string, unknown> = {};
  for (const key of ["id", "email", "username", "status"] as const) {
    if (typeof value[key] === "string") user[key] = value[key];
  }
  if (Array.isArray(value.roles)) {
    user.roles = value.roles.filter(
      (role): role is string => typeof role === "string",
    );
  }
  return user;
}

function safePayload(value: Record<string, unknown>) {
  const safe = { ...value };
  delete safe.tokens;
  delete safe.accessToken;
  delete safe.refreshToken;
  return safe;
}

function cookieOptions(maxAge: number) {
  return {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "strict" as const,
    path: "/api/auth",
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

function clearAuthCookies(response: NextResponse) {
  response.headers.set("Cache-Control", "no-store");
  response.cookies.set(ACCESS_COOKIE, "", {
    ...cookieOptions(0),
    maxAge: 0,
  });
  response.cookies.set(REFRESH_COOKIE, "", {
    ...cookieOptions(0),
    maxAge: 0,
  });
  return response;
}

function sameOrigin(request: NextRequest): boolean {
  return request.headers.get("origin") === request.nextUrl.origin;
}

function jsonResponse(
  body: unknown,
  status = 200,
): NextResponse {
  return NextResponse.json(body, {
    status,
    headers: { "Cache-Control": "no-store" },
  });
}

async function readJson(response: Response): Promise<Record<string, unknown>> {
  const text = await response.text();
  if (!text) return {};
  try {
    const result: unknown = JSON.parse(text);
    return isRecord(result)
      ? result
      : { message: "The account service returned an invalid response." };
  } catch {
    return { message: "The account service returned an invalid response." };
  }
}

async function readRequestJson(
  request: NextRequest,
): Promise<{ body?: Record<string, unknown>; error?: NextResponse }> {
  const text = await request.text();
  if (text.length > MAX_BODY_LENGTH) {
    return {
      error: jsonResponse({ message: "Request is too large." }, 413),
    };
  }
  try {
    const value: unknown = JSON.parse(text);
    if (!isRecord(value)) throw new Error("Expected a JSON object.");
    return { body: value };
  } catch {
    return {
      error: jsonResponse({ message: "Enter a valid JSON request." }, 400),
    };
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

async function publicRequest(
  request: NextRequest,
  route: string,
): Promise<NextResponse> {
  const allowedRoutes = new Set([
    "register",
    "forgot-password",
    "reset-password",
    "verify-email",
  ]);
  if (!allowedRoutes.has(route)) {
    return jsonResponse({ message: "Not found." }, 404);
  }
  if (!sameOrigin(request)) {
    return jsonResponse({ message: "Forbidden." }, 403);
  }

  const { body, error } = await readRequestJson(request);
  if (error) return error;
  if (!body) {
    return jsonResponse({ message: "Enter a valid JSON request." }, 400);
  }

  let upstream: Response;
  try {
    upstream = await fetch(`${API_BASE}/auth/${route}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
      cache: "no-store",
    });
  } catch {
    return jsonResponse(
      { message: "The account service is unavailable." },
      503,
    );
  }

  const payload = safePayload(await readJson(upstream));
  if (!upstream.ok) return jsonResponse(payload, upstream.status);

  if (route === "register") {
    const user = safeUser(payload.user);
    if (!user || payload.requiresEmailVerification !== true) {
      return jsonResponse(
        { message: "The account service returned an invalid registration response." },
        502,
      );
    }
    return jsonResponse({
      user,
      requiresEmailVerification: true,
    });
  }
  return jsonResponse(payload);
}

async function login(request: NextRequest): Promise<NextResponse> {
  if (!sameOrigin(request)) {
    return jsonResponse({ message: "Forbidden." }, 403);
  }
  const { body, error } = await readRequestJson(request);
  if (error) return error;
  if (!body) {
    return jsonResponse({ message: "Enter a valid JSON request." }, 400);
  }
  if (
    typeof body.identifier !== "string" ||
    typeof body.password !== "string"
  ) {
    return jsonResponse(
      { message: "Enter your email or username and password." },
      400,
    );
  }

  let upstream: Response;
  try {
    upstream = await fetch(`${API_BASE}/auth/login`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
      cache: "no-store",
    });
  } catch {
    return jsonResponse(
      { message: "The account service is unavailable." },
      503,
    );
  }

  const payload = await readJson(upstream);
  if (!upstream.ok) {
    return jsonResponse(safePayload(payload), upstream.status);
  }
  const user = safeUser(payload.user);
  if (!user || !isTokenPair(payload.tokens)) {
    return jsonResponse(
      { message: "The account service returned an invalid sign-in response." },
      502,
    );
  }

  return setAuthCookies(jsonResponse({ user }), payload.tokens);
}

async function session(request: NextRequest): Promise<NextResponse> {
  let accessToken = request.cookies.get(ACCESS_COOKIE)?.value;
  const refreshToken = request.cookies.get(REFRESH_COOKIE)?.value;
  let rotatedTokens: TokenPair | null = null;

  if (!accessToken && !refreshToken) {
    return jsonResponse({ user: null });
  }

  try {
    if (!accessToken && refreshToken) {
      rotatedTokens = await refreshTokens(refreshToken);
      accessToken = rotatedTokens?.accessToken;
    }
    if (!accessToken) {
      return clearAuthCookies(jsonResponse({ user: null }));
    }

    let upstream = await fetch(`${API_BASE}/auth/me`, {
      headers: { Authorization: `Bearer ${accessToken}` },
      cache: "no-store",
    });
    if (upstream.status === 401 && refreshToken) {
      rotatedTokens = await refreshTokens(refreshToken);
      if (rotatedTokens) {
        upstream = await fetch(`${API_BASE}/auth/me`, {
          headers: { Authorization: `Bearer ${rotatedTokens.accessToken}` },
          cache: "no-store",
        });
      }
    }

    if (upstream.status === 401) {
      return clearAuthCookies(jsonResponse({ user: null }));
    }
    const payload = await readJson(upstream);
    if (!upstream.ok) {
      const response = jsonResponse(safePayload(payload), upstream.status);
      return rotatedTokens
        ? setAuthCookies(response, rotatedTokens)
        : response;
    }
    const user = safeUser(payload);
    if (!user) {
      return jsonResponse(
        { message: "The account service returned an invalid session." },
        502,
      );
    }
    const response = jsonResponse({ user });
    return rotatedTokens
      ? setAuthCookies(response, rotatedTokens)
      : response;
  } catch {
    const response = jsonResponse(
      { message: "The account service is unavailable." },
      503,
    );
    return rotatedTokens
      ? setAuthCookies(response, rotatedTokens)
      : response;
  }
}

async function logout(request: NextRequest): Promise<NextResponse> {
  if (!sameOrigin(request)) {
    return jsonResponse({ message: "Forbidden." }, 403);
  }

  const accessToken = request.cookies.get(ACCESS_COOKIE)?.value;
  const refreshToken = request.cookies.get(REFRESH_COOKIE)?.value;
  let upstreamFailed = false;

  if (accessToken) {
    try {
      let upstream = await fetch(`${API_BASE}/auth/logout`, {
        method: "POST",
        headers: { Authorization: `Bearer ${accessToken}` },
        cache: "no-store",
      });
      if (upstream.status === 401 && refreshToken) {
        const rotatedTokens = await refreshTokens(refreshToken);
        if (rotatedTokens) {
          upstream = await fetch(`${API_BASE}/auth/logout`, {
            method: "POST",
            headers: { Authorization: `Bearer ${rotatedTokens.accessToken}` },
            cache: "no-store",
          });
        }
      }
      upstreamFailed = upstream.status >= 500;
    } catch {
      upstreamFailed = true;
    }
  }

  const response = jsonResponse(
    {
      message: upstreamFailed
        ? "Your browser session ended, but the account service could not confirm sign-out."
        : "Signed out.",
    },
    upstreamFailed ? 503 : 200,
  );
  return clearAuthCookies(response);
}

async function changePassword(request: NextRequest): Promise<NextResponse> {
  if (!sameOrigin(request)) {
    return jsonResponse({ message: "Forbidden." }, 403);
  }
  const { body, error } = await readRequestJson(request);
  if (error) return error;
  if (!body) {
    return jsonResponse({ message: "Enter a valid JSON request." }, 400);
  }
  if (
    typeof body.currentPassword !== "string" ||
    typeof body.newPassword !== "string"
  ) {
    return jsonResponse(
      { message: "Enter your current and new passwords." },
      400,
    );
  }

  let accessToken = request.cookies.get(ACCESS_COOKIE)?.value;
  const refreshToken = request.cookies.get(REFRESH_COOKIE)?.value;
  let rotatedTokens: TokenPair | null = null;
  if (!accessToken && refreshToken) {
    try {
      rotatedTokens = await refreshTokens(refreshToken);
      accessToken = rotatedTokens?.accessToken;
    } catch {
      return jsonResponse(
        { message: "The account service is unavailable." },
        503,
      );
    }
  }
  if (!accessToken) {
    return clearAuthCookies(
      jsonResponse({ message: "Please sign in again." }, 401),
    );
  }

  let upstream: Response;
  try {
    upstream = await fetch(`${API_BASE}/users/me/password`, {
      method: "PATCH",
      headers: {
        Authorization: `Bearer ${accessToken}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify(body),
      cache: "no-store",
    });
    if (upstream.status === 401 && refreshToken) {
      rotatedTokens = await refreshTokens(refreshToken);
      if (rotatedTokens) {
        upstream = await fetch(`${API_BASE}/users/me/password`, {
          method: "PATCH",
          headers: {
            Authorization: `Bearer ${rotatedTokens.accessToken}`,
            "Content-Type": "application/json",
          },
          body: JSON.stringify(body),
          cache: "no-store",
        });
      }
    }
  } catch {
    const response = jsonResponse(
      { message: "The account service is unavailable." },
      503,
    );
    return rotatedTokens
      ? setAuthCookies(response, rotatedTokens)
      : response;
  }

  if (upstream.ok) {
    return clearAuthCookies(
      jsonResponse({ message: "Password changed. Sign in again." }),
    );
  }
  const response = jsonResponse(
    safePayload(await readJson(upstream)),
    upstream.status,
  );
  if (upstream.status === 401) return clearAuthCookies(response);
  return rotatedTokens ? setAuthCookies(response, rotatedTokens) : response;
}

function isAllowedCommerceRoute(method: string, route: string): boolean {
  if (method === "GET") {
    return (
      [
        "commerce/quotes/mine",
        "commerce/orders/mine",
        "commerce/invoices/mine",
        "commerce/products/files/mine",
        "commerce/cart",
        "commerce/subscriptions/mine",
      ].includes(route) ||
      /^commerce\/products\/files\/[A-Za-z0-9_-]+\/download$/.test(route) ||
      /^commerce\/invoices\/[A-Za-z0-9_-]+$/.test(route)
    );
  }
  if (method === "POST") {
    return (
      route === "commerce/cart/items" ||
      route === "commerce/cart/validate-coupon" ||
      route === "commerce/checkout" ||
      route === "commerce/payments/initialize" ||
      route === "commerce/subscriptions" ||
      /^commerce\/courses\/[A-Za-z0-9_-]+\/order$/.test(route) ||
      /^commerce\/payments\/verify\/[A-Za-z0-9_-]+$/.test(route) ||
      /^commerce\/quotes\/[A-Za-z0-9_-]+\/accept$/.test(route) ||
      /^commerce\/subscriptions\/[A-Za-z0-9_-]+\/cancel$/.test(route)
    );
  }
  return (
    method === "DELETE" &&
    /^commerce\/cart\/items\/[A-Za-z0-9_-]+$/.test(route)
  );
}

function isAllowedLearningRoute(method: string, route: string): boolean {
  if (method === "GET") {
    return (
      route === "learning/enrollments/mine" ||
      route === "learning/instructor/courses" ||
      route === "learning/instructor/submissions" ||
      /^learning\/enrollments\/[A-Za-z0-9_-]+$/.test(route) ||
      /^learning\/lessons\/[A-Za-z0-9_-]+\/video-token$/.test(route)
    );
  }
  if (method === "POST") {
    return (
      route === "learning/courses" ||
      /^learning\/courses\/[A-Za-z0-9_-]+\/enroll$/.test(route) ||
      /^learning\/courses\/[A-Za-z0-9_-]+\/modules$/.test(route) ||
      /^learning\/courses\/[A-Za-z0-9_-]+\/quizzes$/.test(route) ||
      /^learning\/courses\/[A-Za-z0-9_-]+\/assignments$/.test(route) ||
      /^learning\/modules\/[A-Za-z0-9_-]+\/lessons$/.test(route) ||
      /^learning\/lessons\/[A-Za-z0-9_-]+\/complete$/.test(route) ||
      /^learning\/lessons\/[A-Za-z0-9_-]+\/video\/upload-url$/.test(route) ||
      /^learning\/quizzes\/[A-Za-z0-9_-]+\/attempt$/.test(route) ||
      /^learning\/assignments\/[A-Za-z0-9_-]+\/submit$/.test(route)
    );
  }
  if (method === "PATCH") {
    return (
      /^learning\/instructor\/courses\/[A-Za-z0-9_-]+$/.test(route) ||
      /^learning\/modules\/[A-Za-z0-9_-]+$/.test(route) ||
      /^learning\/lessons\/[A-Za-z0-9_-]+$/.test(route) ||
      /^learning\/submissions\/[A-Za-z0-9_-]+\/grade$/.test(route)
    );
  }
  if (method === "DELETE") {
    return (
      /^learning\/modules\/[A-Za-z0-9_-]+$/.test(route) ||
      /^learning\/lessons\/[A-Za-z0-9_-]+$/.test(route)
    );
  }
  return false;
}

function isAllowedContentRoute(method: string, route: string): boolean {
  if (method === "GET") {
    return route === "content/author/articles" || route === "content/categories";
  }
  if (method === "POST") {
    return (
      route === "content/articles" ||
      /^content\/articles\/[A-Za-z0-9_-]+\/comments$/.test(route)
    );
  }
  if (method === "PATCH") {
    return /^content\/author\/articles\/[A-Za-z0-9_-]+$/.test(route);
  }
  if (method === "DELETE") {
    return /^content\/author\/articles\/[A-Za-z0-9_-]+$/.test(route);
  }
  return false;
}

function isAllowedProtectedRoute(method: string, route: string): boolean {
  if (route.startsWith("support/")) {
    if (method === "GET") return ["support/workspaces", "support/dashboard", "support/conversations", "support/requests", "support/faqs", "support/wallet", "support/subscription", "support/credit-packages", "support/plans", "support/management/billing", "support/management/credit-packages", "support/management/plans"].includes(route);
    if (method === "POST") return route === "support/workspaces" || route === "support/faqs" || route === "support/payments/initialize" || route === "support/payments/verify" || route === "support/subscriptions/initialize" || route === "support/subscriptions/cancel" || route === "support/management/credit-packages" || route === "support/management/plans";
    if (method === "PATCH") return /^support\/workspaces\/[A-Za-z0-9_-]+\/chatbot$/.test(route) || /^support\/faqs\/[A-Za-z0-9_-]+$/.test(route) || route === "support/management/billing" || /^support\/management\/(credit-packages|plans)\/[A-Za-z0-9_-]+$/.test(route);
    return false;
  }
  if (route.startsWith("commerce/")) {
    return isAllowedCommerceRoute(method, route);
  }
  if (route.startsWith("learning/")) {
    return isAllowedLearningRoute(method, route);
  }
  if (route.startsWith("content/")) {
    return isAllowedContentRoute(method, route);
  }
  if (method === "GET") {
    return (
      route === "users/me" ||
      route === "users/me/sessions" ||
      route === "operations/notifications"
    );
  }
  if (method === "PATCH") {
    return (
      route === "users/me/profile" ||
      route === "users/me/avatar" ||
      /^operations\/notifications\/[A-Za-z0-9_-]+\/read$/.test(route)
    );
  }
  if (method === "DELETE") {
    return /^users\/me\/sessions\/[A-Za-z0-9_-]+$/.test(route);
  }
  return false;
}

async function protectedProxy(
  request: NextRequest,
  route: string,
): Promise<NextResponse> {
  const method = request.method;
  if (!isAllowedProtectedRoute(method, route)) {
    return jsonResponse({ message: "Not found." }, 404);
  }
  if (method !== "GET" && !sameOrigin(request)) {
    return jsonResponse({ message: "Forbidden." }, 403);
  }

  const maxBodyLength =
    route.startsWith("content/") || route.startsWith("learning/")
      ? MAX_CONTENT_BODY_LENGTH
      : MAX_BODY_LENGTH;
  const body = method === "GET" || method === "DELETE"
    ? undefined
    : await request.text();
  if (body && body.length > maxBodyLength) {
    return jsonResponse({ message: "Request is too large." }, 413);
  }
  if (body) {
    try {
      const parsed: unknown = JSON.parse(body);
      if (!isRecord(parsed)) throw new Error("Expected an object.");
    } catch {
      return jsonResponse({ message: "Enter a valid JSON request." }, 400);
    }
  }

  let accessToken = request.cookies.get(ACCESS_COOKIE)?.value;
  const refreshToken = request.cookies.get(REFRESH_COOKIE)?.value;
  let rotatedTokens: TokenPair | null = null;
  const apiPath = route.split("/").map(encodeURIComponent).join("/");
  const query = request.nextUrl.search;

  if (!accessToken && refreshToken) {
    try {
      rotatedTokens = await refreshTokens(refreshToken);
      accessToken = rotatedTokens?.accessToken;
    } catch {
      return jsonResponse(
        { message: "The account service is unavailable." },
        503,
      );
    }
  }
  if (!accessToken) {
    return clearAuthCookies(
      jsonResponse({ message: "Please sign in again." }, 401),
    );
  }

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

  let upstream: Response;
  try {
    upstream = await send(accessToken);
    if (upstream.status === 401 && refreshToken) {
      rotatedTokens = await refreshTokens(refreshToken);
      if (rotatedTokens) upstream = await send(rotatedTokens.accessToken);
    }
  } catch {
    const response = jsonResponse(
      { message: "The account service is unavailable." },
      503,
    );
    return rotatedTokens ? setAuthCookies(response, rotatedTokens) : response;
  }

  const response = new NextResponse(upstream.body, {
    status: upstream.status,
    headers: {
      "Content-Type":
        upstream.headers.get("Content-Type") ?? "application/json",
      "Cache-Control": "no-store",
    },
  });
  if (upstream.status === 401) return clearAuthCookies(response);
  return rotatedTokens ? setAuthCookies(response, rotatedTokens) : response;
}

async function handle(
  request: NextRequest,
  context: RouteContext,
): Promise<NextResponse> {
  const { path } = await context.params;
  const route = path.join("/");

  if (
    route.startsWith("commerce/") ||
    route.startsWith("support/") ||
    route.startsWith("users/") ||
    route.startsWith("learning/") ||
    route.startsWith("content/") ||
    route.startsWith("operations/")
  ) {
    return protectedProxy(request, route);
  }
  if (route === "login" && request.method === "POST") {
    return login(request);
  }
  if (route === "session" && request.method === "GET") {
    return session(request);
  }
  if (route === "logout" && request.method === "POST") {
    return logout(request);
  }
  if (route === "logout-all" && request.method === "POST") {
    if (!sameOrigin(request)) {
      return jsonResponse({ message: "Forbidden." }, 403);
    }
    const accessToken = request.cookies.get(ACCESS_COOKIE)?.value;
    const refreshToken = request.cookies.get(REFRESH_COOKIE)?.value;
    if (accessToken) {
      try {
        const upstream = await fetch(`${API_BASE}/auth/logout-all`, {
          method: "POST",
          headers: { Authorization: `Bearer ${accessToken}` },
          cache: "no-store",
        });
        if (upstream.status === 401 && refreshToken) {
          const rotatedTokens = await refreshTokens(refreshToken);
          if (rotatedTokens) {
            await fetch(`${API_BASE}/auth/logout-all`, {
              method: "POST",
              headers: { Authorization: `Bearer ${rotatedTokens.accessToken}` },
              cache: "no-store",
            });
          }
        }
      } catch {
        // Always clear local cookies even if upstream fails.
      }
    }
    return clearAuthCookies(
      jsonResponse({ message: "Signed out from all sessions." }),
    );
  }
  if (route === "change-password" && request.method === "PATCH") {
    return changePassword(request);
  }
  if (
    ["register", "forgot-password", "reset-password", "verify-email"].includes(
      route,
    ) &&
    request.method === "POST"
  ) {
    return publicRequest(request, route);
  }
  return jsonResponse({ message: "Not found." }, 404);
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
