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

      <section className="products-shell">
        <IntegratedProductDetail slug={slug} />
      </section>
    </main>
  );
}
