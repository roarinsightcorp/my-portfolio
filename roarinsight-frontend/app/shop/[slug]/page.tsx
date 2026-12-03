import type { Metadata } from "next";
import { ProductDetail } from "@/components/storefront";

export const metadata: Metadata = {
  title: "Digital product | RoarInsightCorp",
  robots: { index: false, follow: false },
};

export default async function ProductPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  return <ProductDetail slug={slug} />;
}
