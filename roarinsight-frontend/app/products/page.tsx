import type { Metadata } from "next";
import Link from "next/link";
import { IntegratedProductGrid } from "@/components/integrated-products";

export const metadata: Metadata = {
  title: "RoarInsight products | RoarInsightCorp",
  robots: { index: false, follow: false },
};

export default function ProductsPage() {
  return (
    <main className="commerce-page">
      <header className="commerce-header">
        <Link href="/" className="commerce-brand">
          RoarInsight<span>PRODUCTS</span>
        </Link>
        <nav aria-label="Product navigation">
          <Link href="/">Home</Link>
          <Link href="/account">Account</Link>
          <Link href="/shop">Digital shop</Link>
        </nav>
      </header>
      <section className="products-shell">
        <p className="commerce-eyebrow">MORE TOOLS FOR YOUR WORK</p>
        <h1 className="commerce-title">RoarInsight products.</h1>
        <p className="products-intro">
          Access focused tools and resources from one account. Integrated
          products use your existing RoarInsight identity and available
          customer records.
        </p>
        <IntegratedProductGrid />
      </section>
    </main>
  );
}
