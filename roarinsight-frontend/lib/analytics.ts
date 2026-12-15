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
let lastTrackedPage = "";

function classifySource(url: URL | null): string {
  if (!url) return "direct";
  const host = url.hostname.toLowerCase().replace(/^www\./, "");
  const source = (url.searchParams.get("utm_source") ?? "").toLowerCase();
  const ref = `${source} ${host}`;
  if (/instagram|l\.instagram/.test(ref)) return "instagram";
  if (/facebook|fb\.com|fbclid/.test(ref)) return "facebook";
  if (/(^|\W)x(\W|$)|twitter|t\.co/.test(ref)) return "x";
  if (/tiktok/.test(ref)) return "tiktok";
  if (/youtube|youtu\.be/.test(ref)) return "youtube";
  if (/linkedin/.test(ref)) return "linkedin";
  if (/google|bing|yahoo|duckduckgo|search/.test(ref)) return "organic_search";
  if (source) return source.replace(/[^a-z0-9_-]/g, "").slice(0, 60) || "campaign";
  return "referral";
}

function currentAttribution() {
  const params = new URLSearchParams(window.location.search);
  const hasCampaign = ["utm_source", "utm_medium", "utm_campaign"].some((key) => params.has(key));
  let stored: Record<string, string> = {};
  try { stored = JSON.parse(window.sessionStorage.getItem(attributionKey) ?? "{}"); } catch { /* ignore invalid storage */ }
  if (!stored.landingPage) stored = inMemoryAttribution;
  let referrer: URL | null = null;
  try {
    const parsed = new URL(document.referrer);
    if (parsed.origin !== window.location.origin) referrer = parsed;
  } catch { /* direct visit */ }
  const isFirstTouch = !stored.landingPage;
  const source = isFirstTouch && hasCampaign
    ? classifySource(new URL(`${window.location.origin}${window.location.pathname}${window.location.search}`))
    : isFirstTouch && referrer ? classifySource(referrer) : (stored.source ?? "direct");
  const attribution = {
    source,
    medium: isFirstTouch ? params.get("utm_medium") ?? (referrer ? "referral" : "(none)") : stored.medium ?? "(none)",
    campaign: isFirstTouch ? params.get("utm_campaign") ?? "(not set)" : stored.campaign ?? "(not set)",
    sourceDomain: isFirstTouch ? referrer?.hostname ?? "" : stored.sourceDomain ?? "",
    landingPage: stored.landingPage ?? window.location.pathname,
  };
  inMemoryAttribution = attribution;
  try { window.sessionStorage.setItem(attributionKey, JSON.stringify(attribution)); } catch { /* tracking works without storage */ }
  return attribution;
}

export function trackPageView(path: string) {
  if (typeof window === "undefined" || path.startsWith("/admin") || path.startsWith("/api")) return;
  if (lastTrackedPage === path) return;
  lastTrackedPage = path;
  const attribution = currentAttribution();
  void fetch(`${API_BASE}/operations/analytics/events`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ eventType: "PAGE_VIEW", sessionId: visitorSessionId(), path, metadata: attribution }),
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
    return `${Date.now()}-${Math.random().toString(36).slice(2)}`;
  }
}

export function trackCatalogEvent(
  eventType: string,
  entityType: CatalogEntityType,
  entityId: string,
  metadata?: Record<string, unknown>,
) {
  if (typeof window === "undefined" || !entityId) return;
  const body = {
    eventType,
    entityType,
    entityId,
    sessionId: visitorSessionId(),
    path: window.location.pathname,
    ...(metadata ? { metadata } : {}),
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
  if (typeof window === "undefined" || !entityId) return;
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
