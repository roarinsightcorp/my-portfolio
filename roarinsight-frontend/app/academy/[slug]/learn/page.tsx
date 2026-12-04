import type { Metadata } from "next";
import { CourseLearningPage } from "@/components/course-learning";

export const metadata: Metadata = {
  title: "Your course | Future Tech Academy",
  robots: { index: false, follow: false },
};

export default function Page() {
  return <CourseLearningPage />;
}
