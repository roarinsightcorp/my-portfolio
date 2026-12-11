import type { Metadata } from "next";
import { ArticlesJournalPage } from "@/components/articles-journal";

export const metadata: Metadata = {
  title: "Journal & Field Notes | RoarInsightCorp",
  description:
    "Practical engineering articles, AI notes, workflow automation guides, and digital platform insights from RoarInsightCorp.",
  alternates: { canonical: "/articles" },
};

export default function Page() {
  return <ArticlesJournalPage />;
}
