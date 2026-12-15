import type { Metadata } from "next";
import { RegisterPage } from "@/components/auth-pages";

export const metadata: Metadata = {
  title: "Create account | RoarInsightCorp",
};

export default function Page() {
  return <RegisterPage />;
}
