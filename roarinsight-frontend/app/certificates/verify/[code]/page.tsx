import type { Metadata } from "next";
import { CertificateVerifier } from "@/components/certificate-verifier";

type Props = {
  params: Promise<{ code: string }>;
};

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { code } = await params;
  return {
    title: `Verify ${code} | RoarInsight Future Tech Academy`,
    description: "Official certificate verification for RoarInsight Future Tech Academy.",
  };
}

export default async function Page({ params }: Props) {
  const { code } = await params;
  return <CertificateVerifier initialCode={decodeURIComponent(code)} />;
}
