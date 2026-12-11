import type { Metadata } from "next";
import { CertificateVerifier } from "@/components/certificate-verifier";

export const metadata: Metadata = {
  title: "Verify Certificate | RoarInsight Future Tech Academy",
  description:
    "Verify an official RoarInsight Future Tech Academy course completion certificate by code.",
  alternates: { canonical: "/certificates/verify" },
};

export default function Page() {
  return <CertificateVerifier />;
}
