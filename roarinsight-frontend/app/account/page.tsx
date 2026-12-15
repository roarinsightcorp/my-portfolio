import type { Metadata } from "next";
import { AccountDashboardPage } from "@/components/account-dashboard";

export const metadata: Metadata = {
  title: "Your account | RoarInsightCorp",
};

export default function Page() {
  return <AccountDashboardPage />;
}
