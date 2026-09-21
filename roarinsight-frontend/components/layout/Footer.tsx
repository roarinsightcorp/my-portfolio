import Link from "next/link";
import { siteConfig } from "@/lib/site";

export function Footer() {
  return (
    <footer className="border-t border-steel/15 bg-ink">
      <div className="mx-auto grid max-w-7xl gap-8 px-5 py-10 md:grid-cols-[1.4fr_1fr] md:px-8">
        <div>
          <p className="font-display text-base font-bold tracking-[0.18em] text-white">
            {siteConfig.name}
          </p>
          <p className="mt-3 max-w-xl text-sm leading-6 text-steel">{siteConfig.tagline}</p>
        </div>
        <div className="flex flex-wrap gap-4 text-sm text-steel md:justify-end">
          {siteConfig.navItems.map((item) => (
            <Link className="transition hover:text-cyan" href={item.href} key={item.href}>
              {item.label}
            </Link>
          ))}
        </div>
      </div>
    </footer>
  );
}
