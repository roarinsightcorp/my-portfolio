import type { Metadata } from "next";
import { CustomerCommercePage } from "@/components/customer-commerce";

export const metadata: Metadata = {
  title: "Your orders & invoices | RoarInsightCorp",
  robots: { index: false, follow: false },
};

export default function Page() {
  return <CustomerCommercePage />;
}
