import type { Metadata } from "next";
import { AccountPage } from "@/components/auth-pages";

export const metadata: Metadata = {
  title: "Your account | RoarInsightCorp",
  robots: { index: false, follow: false },
};

export default function Page() {
  return <AccountPage />;
}
