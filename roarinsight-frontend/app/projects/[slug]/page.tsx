import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getPublicProject } from "@/lib/public-catalog";

type Props = {
  params: Promise<{ slug: string }>;
};

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const project = await getPublicProject(slug);
  if (!project) {
    return {
      title: "Case Study | RoarInsightCorp",
    };
  }
  return {
    title: `${project.title} | RoarInsightCorp Selected Work`,
    description: project.summary,
    alternates: { canonical: `/projects/${encodeURIComponent(project.slug)}` },
  };
}

export default async function ProjectCaseStudyPage({ params }: Props) {
  const { slug } = await params;
  const project = await getPublicProject(slug);
  if (!project) {
    notFound();
  }

  return (
    <main className="commerce-page">
      <header className="commerce-header">
        <Link href="/" className="commerce-brand">
          RoarInsight<span>SELECTED WORK</span>
        </Link>
        <nav aria-label="Case study navigation">
          <Link href="/">Home</Link>
          <Link href="/#projects">All projects</Link>
          <Link href="/services">Services</Link>
          <Link href="/contact">Start a project</Link>
        </nav>
      </header>

      <div className="commerce-shell journal-detail-shell">
        <Link className="learning-back-link" href="/#projects">
          ← Back to selected work
        </Link>

        <article className="journal-article">
          <p className="commerce-eyebrow">
            {project.evidenceLevel.replaceAll("_", " ")} · {project.category}
            {project.year ? ` · ${project.year}` : ""}
          </p>
          <h1 className="commerce-title">{project.title}</h1>
          <p className="journal-excerpt">{project.summary}</p>

          <div className="stack-tags">
            {project.stack.map((item) => (
              <span key={item}>{item}</span>
            ))}
          </div>

          {project.problem && (
            <section className="case-study-block">
              <h2>The problem</h2>
              <p>{project.problem}</p>
            </section>
          )}

          {project.solution && (
            <section className="case-study-block">
              <h2>What we built</h2>
              <p>{project.solution}</p>
            </section>
          )}

          {project.architecture && (
            <section className="case-study-block">
              <h2>System architecture</h2>
              <p>{project.architecture}</p>
            </section>
          )}

          <div className="commerce-return-actions" style={{ justifyContent: "flex-start", marginTop: 28 }}>
            <Link className="commerce-button" href="/#configure">
              Configure a similar build
            </Link>
            <Link className="admin-secondary-button" href="/contact">
              Book a free 15-minute audit
            </Link>
          </div>
        </article>
      </div>
    </main>
  );
}
