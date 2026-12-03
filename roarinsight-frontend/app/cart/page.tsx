import type { Metadata } from "next";
import { CartPage } from "@/components/storefront";

export const metadata: Metadata = {
  title: "Cart | RoarInsightCorp",
  robots: { index: false, follow: false },
};

export default function Page() {
  return <CartPage />;
}
