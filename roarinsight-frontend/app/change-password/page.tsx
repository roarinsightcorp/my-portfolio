import type { Metadata } from "next";
import { ChangePasswordPage } from "@/components/auth-pages";

export const metadata: Metadata = {
  title: "Change password | RoarInsightCorp",
  robots: { index: false, follow: false },
};

export default function Page() {
  return <ChangePasswordPage />;
}
