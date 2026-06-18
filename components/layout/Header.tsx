import Link from "next/link";
import { Cpu } from "lucide-react";
import { siteConfig } from "@/lib/site";

export function Header() {
  return (
    <header className="sticky top-0 z-50 border-b border-steel/15 bg-navy/88 backdrop-blur">
      <div className="mx-auto flex max-w-7xl items-center justify-between px-5 py-4 md:px-8">
        <Link className="flex items-center gap-3" href="/">
          <span className="flex h-10 w-10 items-center justify-center rounded-md border border-cyan/35 bg-cyan/10 text-cyan">
            <Cpu aria-hidden className="h-5 w-5" />
          </span>
          <span className="font-display text-lg font-bold tracking-[0.18em] text-white">
            {siteConfig.name}
          </span>
        </Link>
        <nav className="hidden items-center gap-6 text-sm font-medium text-steel md:flex">
          {siteConfig.navItems.map((item) => (
            <Link className="transition hover:text-cyan" href={item.href} key={item.href}>
              {item.label}
            </Link>
          ))}
        </nav>
        <Link
          className="hidden rounded-md bg-cyan px-4 py-2 text-sm font-semibold text-ink transition hover:bg-mist md:inline-flex"
          href="/contact"
        >
          Work With Me
        </Link>
      </div>
      <nav className="flex gap-1 overflow-x-auto border-t border-steel/10 px-5 py-3 text-sm text-steel md:hidden">
        {siteConfig.navItems.map((item) => (
          <Link
            className="shrink-0 rounded-md px-3 py-2 transition hover:bg-panel hover:text-cyan"
            href={item.href}
            key={item.href}
          >
            {item.label}
          </Link>
        ))}
      </nav>
    </header>
  );
}
