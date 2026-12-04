import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getPublicCourse } from "@/lib/public-catalog";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const course = await getPublicCourse(slug);
  if (!course) {
    return {
      title: "Technology course",
      robots: { index: false, follow: false },
    };
  }

  const description = course.shortSummary || course.description.slice(0, 155);
  const url = `/academy/${encodeURIComponent(course.slug)}`;
  return {
    title: `${course.title} | Future Tech Academy`,
    description,
    alternates: { canonical: url },
    openGraph: {
      type: "website",
      title: `${course.title} | Future Tech Academy`,
      description,
      url,
      ...(course.thumbnail ? { images: [course.thumbnail] } : {}),
    },
    twitter: {
      card: course.thumbnail ? "summary_large_image" : "summary",
      title: course.title,
      description,
      ...(course.thumbnail ? { images: [course.thumbnail] } : {}),
    },
  };
}

export default async function CourseOverviewPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const course = await getPublicCourse(slug);
  if (!course) notFound();

  const schema = {
    "@context": "https://schema.org",
    "@type": "Course",
    name: course.title,
    description: course.shortSummary || course.description,
    provider: {
      "@type": "Organization",
      name: "RoarInsight Future Tech Academy",
      sameAs: "https://roarinsightcorp.vercel.app/academy",
    },
    educationalLevel: course.level,
    about: course.track,
    ...(course.instructor
      ? { instructor: { "@type": "Person", name: course.instructor.username } }
      : {}),
  };

  return (
    <main className="commerce-page">
      <header className="commerce-header">
        <Link href="/" className="commerce-brand">
          RoarInsightCorp<span>FUTURE TECH ACADEMY</span>
        </Link>
        <nav aria-label="Academy navigation">
          <Link href="/">Home</Link>
          <Link href="/services">Services</Link>
          <Link href="/academy">All courses</Link>
          <Link href="/shop">Digital shop</Link>
        </nav>
      </header>
      <article className="commerce-shell">
        <p className="commerce-eyebrow">
          {course.track} · {course.level}
        </p>
        <h1 className="commerce-title">{course.title}</h1>
        <p>{course.shortSummary}</p>
        <p>{course.description}</p>
        {course.ageGroup && <p>Designed for learners aged {course.ageGroup}.</p>}
        {course.instructor?.username && (
          <p>Instructor: {course.instructor.username}</p>
        )}
        {course.modules && course.modules.length > 0 && (
          <section aria-labelledby="course-outline">
            <h2 id="course-outline">Course outline</h2>
            <ol>
              {course.modules.map((module) => (
                <li key={module.id}>{module.title}</li>
              ))}
            </ol>
          </section>
        )}
        <p>
          <Link className="commerce-button" href="/academy">
            View course enrollment options
          </Link>
        </p>
      </article>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(schema).replace(/</g, "\\u003c"),
        }}
      />
    </main>
  );
}
