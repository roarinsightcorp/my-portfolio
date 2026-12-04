import type { Metadata } from "next";
import { AccountDashboardPage } from "@/components/account-dashboard";

export const metadata: Metadata = {
  title: "Your account | RoarInsightCorp",
  robots: { index: false, follow: false },
};

export default function Page() {
  return <AccountDashboardPage />;
}
