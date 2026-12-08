import type { Metadata } from "next";
import Link from "next/link";
import { IntegratedProductDetail } from "@/components/integrated-products";
import { getIntegratedProduct } from "@/lib/product-integrations";

export function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  return params.then(({ slug }) => {
    const product = getIntegratedProduct(slug);
    return {
      title: product
        ? `${product.name} | RoarInsightCorp`
        : "Product | RoarInsightCorp",
      robots: { index: false, follow: false },
    } satisfies Metadata;
  });
}

export default async function ProductDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const product = getIntegratedProduct(slug);

  if (!product) {
    return (
      <main className="commerce-page">
        <section className="commerce-shell commerce-empty">
          <p className="commerce-eyebrow">PRODUCT NOT FOUND</p>
          <h1>This tool is not registered yet.</h1>
          <Link className="commerce-button" href="/products">
            View registered products
          </Link>
        </section>
      </main>
    );
  }

  return (
    <main className="commerce-page">
      <header className="commerce-header">
        <Link href="/" className="commerce-brand">
          RoarInsight<span>PRODUCTS</span>
        </Link>
        <nav aria-label="Product navigation">
          <Link href="/products">All products</Link>
          <Link href="/account">Account</Link>
        </nav>
      </header>
      <section className="products-shell">
        <IntegratedProductDetail slug={slug} />
      </section>
    </main>
  );
}
