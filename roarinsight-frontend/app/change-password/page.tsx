import type { Metadata } from "next";
import { ChangePasswordPage } from "@/components/auth-pages";

export const metadata: Metadata = {
  title: "Change password | RoarInsightCorp",
};

export default function Page() {
  return <ChangePasswordPage />;
}
