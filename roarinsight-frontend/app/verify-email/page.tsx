import type { Metadata } from "next";
import { VerifyEmailPage } from "@/components/auth-pages";

export const metadata: Metadata = {
  title: "Verify email | RoarInsightCorp",
  robots: { index: false, follow: false },
  referrer: "no-referrer",
};

export default function Page() {
  return <VerifyEmailPage />;
}
