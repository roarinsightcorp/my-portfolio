import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "Company | RoarInsightCorp",
  description: "Learn about RoarInsightCorp, explore selected work and journal articles, or get in touch.",
  alternates: { canonical: "/company" },
};

const companyLinks = [
  {
    eyebrow: "OUR WORK",
    title: "Projects and case summaries",
    description: "See selected examples of software, data and workflow work.",
    href: "/#projects",
    label: "Explore selected work",
  },
  {
    eyebrow: "IDEAS",
    title: "Journal and articles",
    description: "Read practical notes on technology, AI, automation and learning.",
    href: "/articles",
    label: "Visit the journal",
  },
  {
    eyebrow: "LET’S TALK",
    title: "Contact RoarInsightCorp",
    description: "Tell us what is slowing your work down and we’ll help you find a next step.",
    href: "/contact",
    label: "Start a conversation",
  },
];

export default function CompanyPage() {
  return (
    <main className="commerce-page company-page">
      <section className="commerce-shell company-shell" aria-labelledby="company-title">
        <p className="commerce-eyebrow">ABOUT ROARINSIGHTCORP</p>
        <h1 className="commerce-title" id="company-title">Practical technology, built around real work.</h1>
        <p className="company-intro">
          RoarInsightCorp builds software, AI and automation systems that help organizations work more clearly.
          Through Future Tech Academy, we also help people develop practical technology skills.
        </p>
        <div className="company-link-grid" aria-label="Explore the company">
          {companyLinks.map((item) => (
            <article className="company-link-card" key={item.title}>
              <p className="commerce-eyebrow">{item.eyebrow}</p>
              <h2>{item.title}</h2>
              <p>{item.description}</p>
              <Link href={item.href}>{item.label}<span aria-hidden="true"> ↗</span></Link>
            </article>
          ))}
        </div>
      </section>
    </main>
  );
}
