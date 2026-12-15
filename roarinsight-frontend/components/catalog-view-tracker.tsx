"use client";

import { useEffect, useRef } from "react";
import { trackCatalogView } from "@/lib/analytics";

type Props = {
  entityType: "Product" | "ServiceOffering" | "ProfessionalServiceItem" | "Course";
  entityId: string;
  eventType: "PRODUCT_VIEW" | "SERVICE_VIEW" | "COURSE_VIEW";
};

export function CatalogViewTracker({ entityType, entityId, eventType }: Props) {
  const marker = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    const target = marker.current?.parentElement;
    if (!target) return;
    const track = () => trackCatalogView(entityType, entityId, eventType);
    if (typeof IntersectionObserver === "undefined") {
      track();
      window.addEventListener("analytics-consent-change", track);
      return () => window.removeEventListener("analytics-consent-change", track);
    }

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          track();
          observer.disconnect();
        }
      },
      { threshold: 0.2 },
    );
    observer.observe(target);
    window.addEventListener("analytics-consent-change", track);
    return () => {
      observer.disconnect();
      window.removeEventListener("analytics-consent-change", track);
    };
  }, [entityId, entityType, eventType]);

  return <span ref={marker} hidden aria-hidden="true" />;
}
