import type { Metadata } from "next";
import { AcademyPage } from "@/components/academy";

export const metadata: Metadata = {
  title: "Future Tech Academy | RoarInsightCorp",
  description: "Practical technology courses from RoarInsight Future Tech Academy.",
  alternates: { canonical: "/academy" },
};

export default function Page() {
  return <AcademyPage />;
}
