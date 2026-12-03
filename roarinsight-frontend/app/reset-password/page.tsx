import type { Metadata } from "next";
import { ResetPasswordPage } from "@/components/auth-pages";

export const metadata: Metadata = {
  title: "Choose a new password | RoarInsightCorp",
  robots: { index: false, follow: false },
  referrer: "no-referrer",
};

export default function Page() {
  return <ResetPasswordPage />;
}
