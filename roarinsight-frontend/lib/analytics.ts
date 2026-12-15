const API_BASE =
  process.env.NEXT_PUBLIC_ROARINSIGHT_API_URL?.replace(/\/+$/, "") ??
  "http://localhost:3000/api/v1";

type CatalogEntityType =
  | "Product"
  | "ServiceOffering"
  | "ProfessionalServiceItem"
  | "Course";

const recordedViews = new Set<string>();

const attributionKey = "ri_analytics_attribution";
let inMemoryAttribution: Record<string, string> = {};
let pendingFirstTouch: Record<string, string> | null = null;
let fallbackSessionId = "";
let lastTrackedPage = "";
let analyticsConsent: "unknown" | "accepted" | "rejected" = "unknown";
const trackedActions = new Set([
  "LEAD_SUBMITTED", "QUOTE_SUBMITTED", "QUOTE_ACCEPTED", "CART_ITEM_ADDED", "CHECKOUT_STARTED",
  "COURSE_ENROLLED", "PAYMENT_COMPLETED", "CHAT_STARTED", "CONTACT_CLICK", "OUTBOUND_CLICK", "SITE_SEARCH",
]);
const privatePathPrefixes = [
  "/admin", "/account", "/author", "/instructor", "/support", "/login",
  "/register", "/change-password", "/forgot-password", "/reset-password", "/verify-email",
  "/pay", "/checkout", "/cart",
];

export function shouldTrackPublicPath(path: string) {
  const isPrivateLearningPath = /^\/academy\/[^/]+\/learn(?:\/|$)/.test(path);
  return !path.startsWith("/api") && !isPrivateLearningPath && !privatePathPrefixes.some((prefix) => path === prefix || path.startsWith(`${prefix}/`));
}

function classifySource(url: URL | null): string {
  if (!url) return "direct";
  const host = url.hostname.toLowerCase().replace(/^www\./, "");
  const source = cleanCampaignValue(url.searchParams.get("utm_source"))?.toLowerCase() ?? "";
  const ref = `${source} ${host}`;
  if (/instagram|(^|\W)ig(\W|$)|l\.instagram/.test(ref)) return "instagram";
  if (/facebook|(^|\W)fb(\W|$)|fb\.com|meta/.test(ref) || url.searchParams.has("fbclid")) return "facebook";
  if (/(^|\W)x(\W|$)|twitter|t\.co/.test(ref)) return "x";
  if (/tiktok|(^|\W)tt(\W|$)|vm\.tiktok/.test(ref) || url.searchParams.has("ttclid")) return "tiktok";
  if (/youtube|youtu\.be|(^|\W)yt(\W|$)/.test(ref)) return "youtube";
  if (/linkedin|(^|\W)li(\W|$)/.test(ref) || url.searchParams.has("li_fat_id")) return "linkedin";
  if (/google|bing|yahoo|duckduckgo|search/.test(ref) || url.searchParams.has("gclid")) return "organic_search";
  if (source) return source.replace(/[^a-z0-9_-]/g, "").slice(0, 60) || "campaign";
  return "referral";
}

// Capture the first page's attribution in memory before asking for consent. This
// preserves campaign details through client-side navigation without writing
// analytics identifiers to storage until the visitor opts in.
export function primeAnalyticsAttribution() {
  if (typeof window === "undefined" || pendingFirstTouch) return;
  const params = new URLSearchParams(window.location.search);
  const hasCampaign = ["utm_source", "utm_medium", "utm_campaign", "fbclid", "ttclid", "twclid", "li_fat_id", "gclid"].some((key) => params.has(key));
  let referrer: URL | null = null;
  try {
    const parsed = new URL(document.referrer);
    if (parsed.origin !== window.location.origin) referrer = parsed;
  } catch { /* direct visit */ }
  const landingPage = safeAnalyticsPath(window.location.pathname);
  const landingUrl = new URL(`${window.location.origin}${window.location.pathname}${window.location.search}`);
  pendingFirstTouch = {
    source: hasCampaign ? classifySource(landingUrl) : referrer ? classifySource(referrer) : "direct",
    medium: cleanCampaignValue(params.get("utm_medium")) ?? (referrer ? "referral" : "(none)"),
    campaign: cleanCampaignValue(params.get("utm_campaign")) ?? "(not set)",
    sourceDomain: referrer?.hostname ?? "",
    landingPage,
  };
}

function cleanCampaignValue(value: string | null, maxLength = 80) {
  if (!value || value.includes("@")) return null;
  const cleaned = value.trim().replace(/[^a-zA-Z0-9 _.-]/g, "").slice(0, maxLength);
  return cleaned || null;
}

function safeAnalyticsPath(path: string) {
  return path
    .replace(/^\/pay\/[^/]+/i, "/pay/[token]")
    .replace(/^\/certificates\/verify\/[^/]+/i, "/certificates/verify/[code]")
    .slice(0, 500);
}

function currentAttribution() {
  primeAnalyticsAttribution();
  const params = new URLSearchParams(window.location.search);
  const hasCampaign = ["utm_source", "utm_medium", "utm_campaign", "fbclid", "ttclid", "twclid", "li_fat_id", "gclid"].some((key) => params.has(key));
  let stored: Record<string, string> = {};
  try { stored = JSON.parse(window.sessionStorage.getItem(attributionKey) ?? "{}"); } catch { /* ignore invalid storage */ }
  if (!stored.landingPage) stored = inMemoryAttribution;
  let referrer: URL | null = null;
  try {
    const parsed = new URL(document.referrer);
    if (parsed.origin !== window.location.origin) referrer = parsed;
  } catch { /* direct visit */ }
  const isFirstTouch = !stored.landingPage;
  const firstTouch = pendingFirstTouch ?? (isFirstTouch ? {
    source: hasCampaign ? classifySource(new URL(`${window.location.origin}${window.location.pathname}${window.location.search}`)) : referrer ? classifySource(referrer) : "direct",
    medium: cleanCampaignValue(params.get("utm_medium")) ?? (referrer ? "referral" : "(none)"),
    campaign: cleanCampaignValue(params.get("utm_campaign")) ?? "(not set)",
    sourceDomain: referrer?.hostname ?? "",
    landingPage: safeAnalyticsPath(window.location.pathname),
  } : null);
  const attribution = {
    analyticsConsent: "accepted",
    source: isFirstTouch ? firstTouch?.source ?? "direct" : stored.source ?? "direct",
    medium: isFirstTouch ? firstTouch?.medium ?? "(none)" : stored.medium ?? "(none)",
    campaign: isFirstTouch ? firstTouch?.campaign ?? "(not set)" : stored.campaign ?? "(not set)",
    sourceDomain: isFirstTouch ? firstTouch?.sourceDomain ?? "" : stored.sourceDomain ?? "",
    landingPage: safeAnalyticsPath(stored.landingPage ?? firstTouch?.landingPage ?? window.location.pathname),
  };
  inMemoryAttribution = attribution;
  if (isFirstTouch) pendingFirstTouch = { source: attribution.source, medium: attribution.medium, campaign: attribution.campaign, sourceDomain: attribution.sourceDomain, landingPage: attribution.landingPage };
  try { window.sessionStorage.setItem(attributionKey, JSON.stringify(attribution)); } catch { /* tracking works without storage */ }
  return attribution;
}

export function trackPageView(path: string) {
  if (typeof window === "undefined" || !hasAnalyticsConsent()) return;
  if (!shouldTrackPublicPath(path)) {
    lastTrackedPage = "";
    return;
  }
  const safePath = safeAnalyticsPath(path);
  if (lastTrackedPage === safePath) return;
  lastTrackedPage = safePath;
  sendAnalyticsEvent("PAGE_VIEW", {}, safePath);
}

export function trackAnalyticsAction(
  eventType: string,
  details: Record<string, string | number> = {},
) {
  if (typeof window === "undefined" || !hasAnalyticsConsent() || !shouldTrackPublicPath(window.location.pathname) || !trackedActions.has(eventType)) return;
  sendAnalyticsEvent(eventType, details, safeAnalyticsPath(window.location.pathname));
}

export function getAnalyticsConsent(): "unknown" | "accepted" | "rejected" {
  if (typeof window === "undefined") return "unknown";
  try {
    const saved = window.localStorage.getItem("ri_analytics_consent");
    analyticsConsent = saved === "accepted" || saved === "rejected" ? saved : "unknown";
  } catch { /* explicit consent remains session-only if storage is unavailable */ }
  return analyticsConsent;
}

export function setAnalyticsConsent(value: "accepted" | "rejected") {
  analyticsConsent = value;
  try { window.localStorage.setItem("ri_analytics_consent", value); } catch { /* keep the choice in memory */ }
  if (value === "accepted") lastTrackedPage = "";
  window.dispatchEvent(new CustomEvent("analytics-consent-change"));
}

export function resetAnalyticsConsent() {
  analyticsConsent = "unknown";
  try { window.localStorage.removeItem("ri_analytics_consent"); } catch { /* keep the choice in memory */ }
  lastTrackedPage = "";
  window.dispatchEvent(new CustomEvent("analytics-consent-change"));
}

function hasAnalyticsConsent() {
  return getAnalyticsConsent() === "accepted";
}

function sendAnalyticsEvent(eventType: string, details: Record<string, string | number>, path: string) {
  const attribution = currentAttribution();
  void fetch(`${API_BASE}/operations/analytics/events`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ eventType, sessionId: visitorSessionId(), path, metadata: { ...attribution, ...details } }),
    keepalive: true,
  }).catch(() => undefined);
}

function visitorSessionId(): string {
  try {
    const stored = window.sessionStorage.getItem("ri_analytics_session");
    if (stored) return stored;
    const bytes = new Uint8Array(16);
    window.crypto.getRandomValues(bytes);
    const generated = Array.from(bytes, (byte) =>
      byte.toString(16).padStart(2, "0"),
    ).join("");
    window.sessionStorage.setItem("ri_analytics_session", generated);
    return generated;
  } catch {
    if (!fallbackSessionId) fallbackSessionId = `${Date.now()}-${Math.random().toString(36).slice(2)}`;
    return fallbackSessionId;
  }
}

export function trackCatalogEvent(
  eventType: string,
  entityType: CatalogEntityType,
  entityId: string,
  metadata?: Record<string, unknown>,
) {
  if (typeof window === "undefined" || !hasAnalyticsConsent() || !entityId || !shouldTrackPublicPath(window.location.pathname)) return;
  const body = {
    eventType,
    entityType,
    entityId,
    sessionId: visitorSessionId(),
    path: safeAnalyticsPath(window.location.pathname),
    metadata: { ...currentAttribution(), ...(metadata ?? {}) },
  };
  void fetch(`${API_BASE}/operations/analytics/events`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
    keepalive: true,
  })
    .then((response) => {
      if (!response.ok) {
        console.error(`Analytics event "${eventType}" was rejected (${response.status}).`);
      }
    })
    .catch((error: unknown) => {
      console.error(`Analytics event "${eventType}" could not be recorded.`, error);
    });
}

export function trackCatalogView(
  entityType: CatalogEntityType,
  entityId: string,
  eventType: "PRODUCT_VIEW" | "SERVICE_VIEW" | "COURSE_VIEW",
) {
  if (typeof window === "undefined" || !hasAnalyticsConsent() || !entityId) return;
  const viewKey = `${entityType}:${entityId}:${window.location.pathname}`;
  if (recordedViews.has(viewKey)) return;
  recordedViews.add(viewKey);

  const sessionId = visitorSessionId();
  trackCatalogEvent(eventType, entityType, entityId, { sessionId });

  const referrer = document.referrer;
  if (referrer) {
    try {
      const source = new URL(referrer);
      if (source.origin !== window.location.origin) {
        trackCatalogEvent("REFERRAL_VISIT", entityType, entityId, {
          sourceDomain: source.hostname,
          sessionId,
        });
      }
    } catch (error) {
      console.error("The referring page URL could not be parsed.", error);
    }
  }
}
