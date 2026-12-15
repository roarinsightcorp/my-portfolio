import type { Metadata } from "next";
import { ResetPasswordPage } from "@/components/auth-pages";

export const metadata: Metadata = {
  title: "Choose a new password | RoarInsightCorp",
  referrer: "no-referrer",
};

export default function Page() {
  return <ResetPasswordPage />;
}
