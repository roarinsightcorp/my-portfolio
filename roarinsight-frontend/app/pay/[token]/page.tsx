import type { Metadata } from "next";
import { PaymentCheckout } from "@/components/payment-checkout";

export const metadata: Metadata = {
  title: "Pay invoice | RoarInsightCorp",
  referrer: "no-referrer",
  robots: { index: false, follow: false },
};

export default async function PaymentPage({
  params,
}: {
  params: Promise<{ token: string }>;
}) {
  const { token } = await params;
  return <PaymentCheckout token={token} />;
}
