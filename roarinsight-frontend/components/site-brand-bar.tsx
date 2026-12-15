"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect } from "react";
import { trackPageView } from "@/lib/analytics";

export function SiteBrandBar() {
  const pathname = usePathname();

  useEffect(() => {
    if (pathname) trackPageView(pathname);
  }, [pathname]);

  if (pathname === "/") return null;

  return (
    <header className="site-brand-bar">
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
    </header>
  );
}
