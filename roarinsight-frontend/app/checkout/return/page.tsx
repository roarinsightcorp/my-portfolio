import type { Metadata } from "next";
import { CheckoutReturnPage } from "@/components/customer-commerce";

export const metadata: Metadata = {
  title: "Payment status | RoarInsightCorp",
  robots: { index: false, follow: false },
};

export default function Page() {
  return <CheckoutReturnPage />;
}
