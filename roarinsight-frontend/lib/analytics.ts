const API_BASE =
  process.env.NEXT_PUBLIC_ROARINSIGHT_API_URL?.replace(/\/+$/, "") ??
  "http://localhost:8000/api/v1";

type CatalogEntityType =
  | "Product"
  | "ServiceOffering"
  | "ProfessionalServiceItem"
  | "Course";

const recordedViews = new Set<string>();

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
