import type { Metadata } from "next";
import { ProductCatalog } from "@/components/storefront";

export const metadata: Metadata = {
  title: "Digital shop | RoarInsightCorp",
  description: "Explore digital tools and resources from RoarInsightCorp.",
};

export default function ShopPage() {
  return <ProductCatalog />;
}
