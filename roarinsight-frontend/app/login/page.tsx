import type { Metadata } from "next";
import { LoginPage } from "@/components/auth-pages";

export const metadata: Metadata = {
  title: "Sign in | RoarInsightCorp",
};

export default function Page() {
  return <LoginPage />;
}
