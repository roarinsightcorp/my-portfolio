import type { Metadata } from "next";
import { IntegratedProductGrid } from "@/components/integrated-products";

export const metadata: Metadata = {
  title: "RoarInsight products | RoarInsightCorp",
};

export default function ProductsPage() {
  return (
    <main className="commerce-page">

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
