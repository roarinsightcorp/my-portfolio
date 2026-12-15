"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { getAnalyticsConsent, primeAnalyticsAttribution, resetAnalyticsConsent, setAnalyticsConsent, shouldTrackPublicPath, trackAnalyticsAction, trackPageView } from "@/lib/analytics";

type ClarityFn = ((...args: unknown[]) => void) & { q?: unknown[][] };
type ClarityWindow = Window & { clarity?: ClarityFn };

export function SiteBrandBar() {
  const pathname = usePathname();
  const [consent, setConsent] = useState<"unknown" | "accepted" | "rejected">("unknown");

  useEffect(() => {
    primeAnalyticsAttribution();
    if (pathname) trackPageView(pathname);
  }, [pathname]);

  useEffect(() => setConsent(getAnalyticsConsent()), []);

  useEffect(() => {
    const clarityWindow = window as ClarityWindow;
    if (consent !== "accepted" || !shouldTrackPublicPath(pathname ?? "")) {
      clarityWindow.clarity?.("consentv2", { ad_Storage: "denied", analytics_Storage: "denied" });
      clarityWindow.clarity?.("consent", false);
      return;
    }
    if (!clarityWindow.clarity) {
      const clarity = ((...args: unknown[]) => {
        clarity.q = clarity.q ?? [];
        clarity.q.push(args);
      }) as ClarityFn;
      clarityWindow.clarity = clarity;
    }
    clarityWindow.clarity("consentv2", { ad_Storage: "denied", analytics_Storage: "granted" });
    if (!document.getElementById("clarity-tracking")) {
      const script = document.createElement("script");
      script.id = "clarity-tracking";
      script.async = true;
      script.src = "https://www.clarity.ms/tag/zqt1sij4te?ref=bwt";
      document.head.appendChild(script);
    }
  }, [consent, pathname]);

  useEffect(() => {
    function recordLinkClick(event: MouseEvent) {
      const anchor = (event.target as HTMLElement | null)?.closest("a[href]");
      if (!anchor) return;
      const href = anchor.href.toLowerCase();
      if (href.startsWith("mailto:")) {
        trackAnalyticsAction("CONTACT_CLICK", { method: "email" });
      } else if (href.startsWith("tel:") || href.includes("wa.me/") || href.includes("whatsapp.com/")) {
        trackAnalyticsAction("CONTACT_CLICK", { method: href.startsWith("tel:") ? "phone" : "whatsapp" });
      } else {
        try {
          const destination = new URL(anchor.href);
          if (destination.origin !== window.location.origin) {
            trackAnalyticsAction("OUTBOUND_CLICK", { destination: destination.hostname });
          }
        } catch { /* ignore non-URL links */ }
      }
    }
    document.addEventListener("click", recordLinkClick);
    return () => document.removeEventListener("click", recordLinkClick);
  }, []);

  return (
    <>
      {pathname !== "/" && <header className="site-brand-bar">
        <Link className="site-brand-bar-link" href="/" aria-label="RoarInsightCorp home">
          <Image
            src="/images/logo.png"
            alt=""
            width={40}
            height={40}
            className="site-brand-bar-logo"
            priority
          />
          <span className="site-brand-bar-copy">
            <strong>RoarInsightCorp</strong>
            <small>Build the Future.</small>
          </span>
        </Link>
      </header>}
      {consent === "unknown" && shouldTrackPublicPath(pathname ?? "") && <aside role="region" aria-label="Analytics preference" style={{ position: "fixed", zIndex: 1000, right: 16, bottom: 16, width: "min(440px, calc(100% - 32px))", padding: 18, border: "1px solid #d8e2da", borderRadius: 12, background: "#fff", color: "#18372d", boxShadow: "0 12px 40px #10241f24" }}>
        <strong style={{ display: "block", marginBottom: 6 }}>Help us improve the site</strong>
        <p style={{ margin: "0 0 14px", color: "#56675d", fontSize: 13, lineHeight: 1.5 }}>Optional analytics counts page visits and key actions and uses Microsoft Clarity to understand how visitors use the site. You can decline and still use the site, and change this choice later in Privacy settings.</p>
        <div style={{ display: "flex", justifyContent: "flex-end", gap: 8 }}>
          <button type="button" onClick={() => { setAnalyticsConsent("rejected"); setConsent("rejected"); }} style={{ padding: "9px 12px", border: "1px solid #d8e2da", borderRadius: 7, background: "#fff", cursor: "pointer" }}>Decline</button>
          <button type="button" onClick={() => { setAnalyticsConsent("accepted"); setConsent("accepted"); if (pathname) trackPageView(pathname); }} style={{ padding: "9px 12px", border: 0, borderRadius: 7, background: "#173f34", color: "#fff", cursor: "pointer" }}>Allow analytics</button>
        </div>
      </aside>}
      {consent !== "unknown" && shouldTrackPublicPath(pathname ?? "") && <button type="button" onClick={() => { resetAnalyticsConsent(); setConsent("unknown"); }} style={{ position: "fixed", zIndex: 999, right: 16, bottom: 16, padding: "8px 11px", border: "1px solid #d8e2da", borderRadius: 20, background: "#fff", color: "#18372d", fontSize: 11, cursor: "pointer" }}>Privacy settings</button>}
    </>
  );
}
