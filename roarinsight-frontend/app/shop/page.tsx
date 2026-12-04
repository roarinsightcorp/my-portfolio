import type { Metadata } from "next";
import { ProductCatalog } from "@/components/storefront";

export const metadata: Metadata = {
  title: "Digital shop | RoarInsightCorp",
  description: "Explore digital tools and resources from RoarInsightCorp.",
  alternates: { canonical: "/shop" },
};

export default function ShopPage() {
  return <ProductCatalog />;
}
