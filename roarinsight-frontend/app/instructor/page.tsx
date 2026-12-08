import type { Metadata } from "next";
import { InstructorDashboardPage } from "@/components/instructor-dashboard";

export const metadata: Metadata = {
  title: "Instructor studio | RoarInsightCorp",
  robots: { index: false, follow: false },
};

export default function InstructorPage() {
  return <InstructorDashboardPage />;
}
