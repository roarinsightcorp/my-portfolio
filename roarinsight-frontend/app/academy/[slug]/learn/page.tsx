import type { Metadata } from "next";
import { CourseLearningPage } from "@/components/course-learning";

export const metadata: Metadata = {
  title: "Your course | Future Tech Academy",
};

export default function Page() {
  return <CourseLearningPage />;
}
