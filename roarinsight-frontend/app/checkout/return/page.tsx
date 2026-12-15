import type { Metadata } from "next";
import { CheckoutReturnPage } from "@/components/customer-commerce";

export const metadata: Metadata = {
  title: "Payment status | RoarInsightCorp",
};

export default function Page() {
  return <CheckoutReturnPage />;
}
