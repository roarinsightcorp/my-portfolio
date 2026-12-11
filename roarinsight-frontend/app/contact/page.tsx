import type { Metadata } from "next";
import Link from "next/link";
import { AuditInquiryForm } from "@/components/audit-inquiry";

export const metadata: Metadata = {
  title: "Contact & Workflow Audit | RoarInsightCorp",
  description:
    "Book a free 15-minute workflow audit or reach RoarInsightCorp about custom software, AI, automation, and Future Tech Academy training.",
  alternates: { canonical: "/contact" },
};

export default function ContactPage() {
  return (
    <main className="commerce-page">
      <header className="commerce-header">
        <Link href="/" className="commerce-brand">
          RoarInsight<span>CONTACT &amp; DISCOVERY</span>
        </Link>
        <nav aria-label="Contact navigation">
          <Link href="/">Home</Link>
          <Link href="/services">Services</Link>
          <Link href="/articles">Journal</Link>
          <Link href="/academy">Academy</Link>
          <Link href="/shop">Shop</Link>
        </nav>
      </header>

      <div className="commerce-shell journal-detail-shell">
        <p className="commerce-eyebrow">START A CONVERSATION</p>
        <h1 className="commerce-title">
          Tell us the challenge. We’ll help you find a practical next step.
        </h1>

        <div className="portal-identity-card" style={{ marginTop: 24 }}>
          <AuditInquiryForm />
        </div>
      </div>
    </main>
  );
}
