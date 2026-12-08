import type { Metadata } from "next";
import { AuthorDashboardPage } from "@/components/author-dashboard";

export const metadata: Metadata = {
  title: "Author studio | RoarInsightCorp",
  robots: { index: false, follow: false },
};

export default function AuthorPage() {
  return <AuthorDashboardPage />;
}
