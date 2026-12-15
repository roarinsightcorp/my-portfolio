import type { Metadata } from "next";
import { LandingPageRedesign } from "@/components/landing-page-redesign";

export const metadata: Metadata = {
  alternates: { canonical: "/" },
};

export default function Home() {
  return <LandingPageRedesign />;
}
