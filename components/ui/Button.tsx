import Link from "next/link";
import type { ComponentType } from "react";
import type { LucideProps } from "lucide-react";

type ButtonProps = {
  href: string;
  children: React.ReactNode;
  variant?: "primary" | "secondary";
  icon?: ComponentType<LucideProps>;
};

export function Button({ href, children, variant = "primary", icon: Icon }: ButtonProps) {
  const classes =
    variant === "primary"
      ? "bg-cyan text-ink hover:bg-mist"
      : "border border-steel/30 text-mist hover:border-cyan hover:text-white";

  return (
    <Link
      className={`inline-flex min-h-11 items-center justify-center gap-2 rounded-md px-5 py-3 text-sm font-semibold transition ${classes}`}
      href={href}
    >
      {Icon ? <Icon aria-hidden className="h-4 w-4" /> : null}
      {children}
    </Link>
  );
}
