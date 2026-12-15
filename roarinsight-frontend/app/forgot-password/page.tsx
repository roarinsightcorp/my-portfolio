import type { Metadata } from "next";
import { ForgotPasswordPage } from "@/components/auth-pages";

export const metadata: Metadata = {
  title: "Reset password | RoarInsightCorp",
};

export default function Page() {
  return <ForgotPasswordPage />;
}
