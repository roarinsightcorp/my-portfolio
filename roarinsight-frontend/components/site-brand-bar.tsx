"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { getAnalyticsConsent, primeAnalyticsAttribution, resetAnalyticsConsent, setAnalyticsConsent, shouldTrackPublicPath, trackAnalyticsAction, trackPageView } from "@/lib/analytics";

type ClarityFn = ((...args: unknown[]) => void) & { q?: unknown[][] };
type ClarityWindow = Window & { clarity?: ClarityFn };
type GoogleTagWindow = Window & {
  dataLayer?: unknown[];
  gtag?: (...args: unknown[]) => void;
};

const googleTagManagerId = process.env.NEXT_PUBLIC_GTM_ID || "GTM-TV5FXVN3";

function updateGoogleConsent(analyticsAllowed: boolean) {
  const googleWindow = window as GoogleTagWindow;
  googleWindow.dataLayer = googleWindow.dataLayer || [];
  googleWindow.gtag = googleWindow.gtag || ((...args: unknown[]) => {
    googleWindow.dataLayer?.push(args);
  });
  googleWindow.gtag("consent", "update", {
    analytics_storage: analyticsAllowed ? "granted" : "denied",
    ad_storage: "denied",
    ad_user_data: "denied",
    ad_personalization: "denied",
  });
}

function loadGoogleTagManager() {
  const googleWindow = window as GoogleTagWindow;
  googleWindow.dataLayer = googleWindow.dataLayer || [];
  googleWindow.gtag = googleWindow.gtag || ((...args: unknown[]) => {
    googleWindow.dataLayer?.push(args);
  });
  if (document.getElementById("google-tag-manager")) {
    updateGoogleConsent(true);
    return;
  }

  googleWindow.gtag("consent", "default", {
    analytics_storage: "denied",
    ad_storage: "denied",
    ad_user_data: "denied",
    ad_personalization: "denied",
  });
  googleWindow.gtag("consent", "update", {
    analytics_storage: "granted",
    ad_storage: "denied",
    ad_user_data: "denied",
    ad_personalization: "denied",
  });
  googleWindow.dataLayer.push({ "gtm.start": Date.now(), event: "gtm.js" });

  const script = document.createElement("script");
  script.id = "google-tag-manager";
  script.async = true;
  script.src = `https://www.googletagmanager.com/gtm.js?id=${encodeURIComponent(googleTagManagerId)}`;
  document.head.appendChild(script);
}

export function SiteBrandBar() {
  const pathname = usePathname();
  const [consent, setConsent] = useState<"unknown" | "accepted" | "rejected">("unknown");
  const [menuOpen, setMenuOpen] = useState(false);

  useEffect(() => {
    primeAnalyticsAttribution();
    if (pathname) trackPageView(pathname);
  }, [pathname]);

  useEffect(() => setConsent(getAnalyticsConsent()), []);

  useEffect(() => {
    if (consent === "accepted" && shouldTrackPublicPath(pathname ?? "")) {
      loadGoogleTagManager();
      return;
    }
    if (document.getElementById("google-tag-manager")) updateGoogleConsent(false);
  }, [consent, pathname]);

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
    setMenuOpen(false);
  }, [pathname]);

  useEffect(() => {
    function recordLinkClick(event: MouseEvent) {
      const anchor = (event.target as HTMLElement | null)?.closest<HTMLAnchorElement>("a[href]");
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

  const showNavigation = pathname != null && !/^\/academy\/[^/]+\/learn(?:\/|$)/.test(pathname) && ![
    "/admin", "/account", "/author", "/instructor", "/support", "/login",
    "/register", "/change-password", "/forgot-password", "/reset-password",
    "/verify-email", "/pay", "/checkout", "/cart",
  ].some((prefix) => pathname === prefix || pathname?.startsWith(`${prefix}/`));
  const isActive = (href: string) => href === "/"
    ? pathname === "/"
    : pathname === href || pathname?.startsWith(`${href}/`);

  return (
    <>
      {showNavigation && <header className="site-brand-bar">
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
        <button
          className="site-nav-toggle"
          type="button"
          aria-label={menuOpen ? "Close navigation" : "Open navigation"}
          aria-expanded={menuOpen}
          aria-controls="site-primary-navigation"
          onClick={() => setMenuOpen((open) => !open)}
        >
          {menuOpen ? "Close" : "Menu"}
        </button>
        <nav id="site-primary-navigation" className={menuOpen ? "site-primary-nav site-primary-nav-open" : "site-primary-nav"} aria-label="Main navigation">
          <div className="site-primary-links">
            <Link href="/" onClick={() => setMenuOpen(false)} aria-current={isActive("/") ? "page" : undefined}>Home</Link>
            <Link href="/services" onClick={() => setMenuOpen(false)} aria-current={isActive("/services") ? "page" : undefined}>Services</Link>
            <Link href="/products" onClick={() => setMenuOpen(false)} aria-current={isActive("/products") || isActive("/shop") ? "page" : undefined}>Products</Link>
            <Link href="/academy" onClick={() => setMenuOpen(false)} aria-current={isActive("/academy") ? "page" : undefined}>Academy</Link>
            <Link href="/company" onClick={() => setMenuOpen(false)} aria-current={isActive("/company") ? "page" : undefined}>Company</Link>
          </div>
          <div className="site-primary-actions">
            <Link className="site-sign-in" href="/login" onClick={() => setMenuOpen(false)}>Sign in</Link>
            <Link className="site-quote-link" href="/contact" onClick={() => setMenuOpen(false)}>Get a quote <span aria-hidden="true">↗</span></Link>
          </div>
        </nav>
      </header>}
      {consent === "unknown" && shouldTrackPublicPath(pathname ?? "") && <aside role="region" aria-label="Analytics preference" style={{ position: "fixed", zIndex: 1000, right: 16, bottom: 16, width: "min(440px, calc(100% - 32px))", padding: 18, border: "1px solid #d8e2da", borderRadius: 12, background: "#fff", color: "#18372d", boxShadow: "0 12px 40px #10241f24" }}>
        <strong style={{ display: "block", marginBottom: 6 }}>Help us improve the site</strong>
        <p style={{ margin: "0 0 14px", color: "#56675d", fontSize: 13, lineHeight: 1.5 }}>Optional analytics uses Google Analytics and Microsoft Clarity to understand site visits and key actions. These tools load only if you allow analytics. You can decline and still use the site, and change this choice later in Privacy settings.</p>
        <div style={{ display: "flex", justifyContent: "flex-end", gap: 8 }}>
          <button type="button" onClick={() => { setAnalyticsConsent("rejected"); setConsent("rejected"); }} style={{ padding: "9px 12px", border: "1px solid #d8e2da", borderRadius: 7, background: "#fff", cursor: "pointer" }}>Decline</button>
          <button type="button" onClick={() => { setAnalyticsConsent("accepted"); setConsent("accepted"); if (pathname) trackPageView(pathname); }} style={{ padding: "9px 12px", border: 0, borderRadius: 7, background: "#173f34", color: "#fff", cursor: "pointer" }}>Allow analytics</button>
        </div>
      </aside>}
      {consent !== "unknown" && shouldTrackPublicPath(pathname ?? "") && <button type="button" onClick={() => { resetAnalyticsConsent(); setConsent("unknown"); }} style={{ position: "fixed", zIndex: 999, right: 16, bottom: 16, padding: "8px 11px", border: "1px solid #d8e2da", borderRadius: 20, background: "#fff", color: "#18372d", fontSize: 11, cursor: "pointer" }}>Privacy settings</button>}
    </>
  );
}
