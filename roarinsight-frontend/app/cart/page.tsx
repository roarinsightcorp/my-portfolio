import type { Metadata } from "next";
import { CartPage } from "@/components/storefront";

export const metadata: Metadata = {
  title: "Cart | RoarInsightCorp",
};

export default function Page() {
  return <CartPage />;
}
