import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getSeoServicePage, seoServicePages } from "@/lib/seo-service-pages";

export function generateStaticParams() {
  return seoServicePages.map(({ slug }) => ({ slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const service = getSeoServicePage(slug);
  if (!service) return { title: "Technology services | RoarInsightCorp" };

  const url = `/services/${service.slug}`;
  return {
    title: service.title,
    description: service.description,
    alternates: { canonical: url },
    openGraph: {
      type: "website",
      title: service.title,
      description: service.description,
      url,
    },
  };
}

export default async function ServiceDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const service = getSeoServicePage(slug);
  if (!service) notFound();

  const schema = {
    "@context": "https://schema.org",
    "@type": "Service",
    name: service.title,
    description: service.description,
    url: `https://roarinsightcorp.com/services/${service.slug}`,
    provider: {
      "@type": "Organization",
      name: "RoarInsightCorp",
      url: "https://roarinsightcorp.com/",
    },
    areaServed: { "@type": "Country", name: "Nigeria" },
  };

  return (
    <main className="services-page service-detail-page">
      <header className="commerce-header">
        <Link href="/" className="commerce-brand">
          RoarInsightCorp<span>BUILD THE FUTURE</span>
        </Link>
        <nav aria-label="Service navigation">
          <Link href="/">Home</Link>
          <Link href="/services">Services</Link>
          <Link href="/#projects">Selected work</Link>
          <Link className="services-nav-cta" href="/contact">
            Start a project <span aria-hidden="true">↗</span>
          </Link>
        </nav>
      </header>

      <section className="services-hero service-detail-hero">
        <div className="services-hero-inner">
          <div className="services-hero-copy">
            <p className="services-overline"><span /> ROARINSIGHTCORP · NIGERIA</p>
            <h1>{service.headline}</h1>
            <p className="services-hero-lede">{service.intro}</p>
            <div className="services-hero-actions">
              <Link className="services-button-primary" href="/contact">
                Discuss your project <span aria-hidden="true">↗</span>
              </Link>
              <Link className="services-button-quiet" href="/#projects">
                See selected work <span aria-hidden="true">↓</span>
              </Link>
            </div>
          </div>
        </div>
      </section>

      <section className="service-detail-content">
        <div className="service-detail-shell">
          <div className="service-detail-columns">
            <section aria-labelledby="service-capabilities-title">
              <p className="services-section-kicker">HOW WE CAN HELP</p>
              <h2 id="service-capabilities-title">What this work can include</h2>
              <ul>
                {service.capabilities.map((capability) => (
                  <li key={capability}>{capability}</li>
                ))}
              </ul>
            </section>
            <section aria-labelledby="service-approach-title">
              <p className="services-section-kicker">A PRACTICAL PROCESS</p>
              <h2 id="service-approach-title">Start with the problem</h2>
              <ol>
                {service.approach.map((step) => (
                  <li key={step}>{step}</li>
                ))}
              </ol>
            </section>
          </div>

          <section className="service-detail-evidence" aria-labelledby="service-evidence-title">
            <p className="services-section-kicker">DOCUMENTED EXPERIENCE</p>
            <h2 id="service-evidence-title">Relevant work and capability</h2>
            <p>{service.evidence}</p>
            {service.evidenceNote && <p>{service.evidenceNote}</p>}
            <Link className="commerce-text-link" href="/#projects">
              Explore selected work <span aria-hidden="true">↗</span>
            </Link>
          </section>

          <section className="service-detail-cta">
            <div>
              <p className="services-section-kicker">PLAN A USEFUL NEXT STEP</p>
              <h2>Tell us what you need to improve.</h2>
              <p>We’ll discuss the goal, constraints and a sensible scope before recommending a build.</p>
            </div>
            <Link className="services-button-primary" href="/contact">
              Contact RoarInsightCorp <span aria-hidden="true">↗</span>
            </Link>
          </section>

          <p className="service-detail-backlink">
            <Link href="/services">Browse all RoarInsightCorp services</Link>
          </p>
        </div>
      </section>

      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(schema).replace(/</g, "\\u003c"),
        }}
      />
    </main>
  );
}
