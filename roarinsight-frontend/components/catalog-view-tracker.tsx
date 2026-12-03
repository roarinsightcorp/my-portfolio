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
    if (typeof IntersectionObserver === "undefined") {
      trackCatalogView(entityType, entityId, eventType);
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          trackCatalogView(entityType, entityId, eventType);
          observer.disconnect();
        }
      },
      { threshold: 0.2 },
    );
    observer.observe(target);
    return () => observer.disconnect();
  }, [entityId, entityType, eventType]);

  return <span ref={marker} hidden aria-hidden="true" />;
}
