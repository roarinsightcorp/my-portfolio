import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "Software, AI, Automation & IT Services | RoarInsightCorp",
  description:
    "Explore RoarInsightCorp services: custom software, websites and digital platforms, AI and machine learning, workflow automation, cybersecurity, data analytics, IT solutions and technology training.",
  alternates: { canonical: "/services" },
  openGraph: {
    title: "Technology Services | RoarInsightCorp",
    description:
      "Practical technology services that help organizations solve real problems and build for sustainable growth.",
    url: "/services",
  },
};

const services = [
  {
    title: "Custom software development",
    slug: "custom-software-development",
    description:
      "Purpose-built systems designed around the way an organization works, rather than forcing its processes into generic software.",
    examples:
      "Business management systems, customer management, e-commerce, booking platforms, learning management systems, internal tools, APIs and database-driven applications.",
  },
  {
    title: "Websites and digital platforms",
    slug: "custom-software-development",
    description:
      "Responsive, professional websites and platforms designed to support clear business and organizational goals.",
    examples:
      "Corporate and business websites, portfolios, education sites, online stores, landing pages, content platforms and custom web applications.",
  },
  {
    title: "Artificial intelligence and machine learning",
    slug: "ai-machine-learning",
    description:
      "Practical AI planned around a defined use case, with a focus on useful outcomes rather than adding technology for its own sake.",
    examples:
      "AI chatbots, customer-support automation, document processing, data analysis, recommendations, computer vision and predictive systems.",
  },
  {
    title: "Business and workflow automation",
    slug: "workflow-automation",
    description:
      "Connected tools, processes and data that reduce repetitive manual work, avoid preventable errors and help teams execute faster.",
    examples:
      "Lead capture, customer onboarding, notifications, reporting, CRM and recruitment workflows, data synchronization and document processing.",
  },
  {
    title: "Cybersecurity and digital protection",
    slug: "",
    description:
      "Security-aware technology design that considers identity, access and protection from the start of a project.",
    examples:
      "Security architecture, authentication, role and permission management, identity systems, threat monitoring and security education.",
  },
  {
    title: "Data science and intelligent analytics",
    slug: "data-processing",
    description:
      "Transforming data into useful information that organizations can apply to decisions and operations.",
    examples:
      "Data analysis and cleaning, visualization, predictive analytics, business intelligence, data pipelines and reporting systems.",
  },
  {
    title: "IT and technology solutions",
    slug: "",
    description:
      "Practical guidance for organizations planning, implementing or improving their technology infrastructure.",
    examples:
      "IT consulting, technology strategy, systems integration, network solutions, digital transformation, support and infrastructure planning.",
  },
  {
    title: "Technology education and training",
    slug: "",
    description:
      "Through RoarInsight Future Tech Academy, learners build practical digital skills and learn to create with technology.",
    examples:
      "Digital literacy, programming, web development, AI, robotics, cybersecurity, data science, digital design and STEM projects.",
  },
];

const serviceMarks = ["<>", "↗", "AI", "↻", "◈", "▥", "⌘", "✳"];
const serviceTracks = [
  "BUILD",
  "CONNECT",
  "INTELLIGENCE",
  "AUTOMATE",
  "PROTECT",
  "UNDERSTAND",
  "ENABLE",
  "TEACH",
];

const deliverySteps = [
  {
    number: "01",
    title: "Understand",
    description: "We listen, map the real challenge, and agree on what success means.",
  },
  {
    number: "02",
    title: "Shape",
    description: "We research options and design a solution that fits your people and process.",
  },
  {
    number: "03",
    title: "Build",
    description: "We develop, test, and refine with clear communication along the way.",
  },
  {
    number: "04",
    title: "Keep improving",
    description: "We launch with care and help your solution adapt as you grow.",
  },
];

const serviceCatalogSchema = {
  "@context": "https://schema.org",
  "@type": "ItemList",
  name: "RoarInsightCorp technology services",
  itemListElement: services.map((service, index) => ({
    "@type": "ListItem",
    position: index + 1,
    item: {
      "@type": "Service",
      name: service.title,
      description: service.description,
      provider: {
        "@type": "Organization",
        name: "RoarInsightCorp",
        url: "https://roarinsightcorp.com/",
      },
    },
  })),
};

export default function ServicesPage() {
  return (
    <main className="services-page">
      <header className="commerce-header">
        <Link href="/" className="commerce-brand">
          RoarInsightCorp<span>BUILD THE FUTURE</span>
        </Link>
        <nav aria-label="Main navigation">
          <Link href="/">Home</Link>
          <Link href="/services">Services</Link>
          <Link href="/shop">Digital shop</Link>
          <Link href="/academy">Future Tech Academy</Link>
          <Link className="services-nav-cta" href="/#configure">Start a project <span aria-hidden="true">↗</span></Link>
        </nav>
      </header>
      <section className="services-hero">
        <div className="services-hero-inner">
          <div className="services-hero-copy">
            <p className="services-overline"><span /> TECHNOLOGY WITH PURPOSE</p>
            <h1>Software, AI &amp; automation <em>for real work.</em></h1>
            <p className="services-hero-lede">
              We build custom software, practical AI, connected workflows and data systems
              around the real needs of Nigerian businesses and organizations.
            </p>
            <div className="services-hero-actions">
              <Link className="services-button-primary" href="/#configure">
                Let&apos;s shape your solution <span aria-hidden="true">↗</span>
              </Link>
              <Link className="services-button-quiet" href="#capabilities">
                Explore what we do <span aria-hidden="true">↓</span>
              </Link>
            </div>
            <div className="services-audience" aria-label="Who we work with">
              <span>For the people doing the work</span>
              <strong>Businesses</strong>
              <i aria-hidden="true" />
              <strong>Organizations</strong>
              <i aria-hidden="true" />
              <strong>Growing ideas</strong>
            </div>
          </div>
          <div className="services-hero-visual" aria-hidden="true">
            <div className="services-visual-card">
              <div className="services-visual-top">
                <span>ROARINSIGHT / STUDIO</span>
                <span className="services-live"><i /> IN PROGRESS</span>
              </div>
              <div className="services-visual-center">
                <div className="services-visual-orb">R<span>↗</span></div>
                <div>
                  <small>START WITH THE WHY</small>
                  <strong>A real challenge.<br />A practical way forward.</strong>
                </div>
              </div>
              <div className="services-visual-flow">
                {deliverySteps.slice(0, 3).map((step) => (
                  <div key={step.number}>
                    <span>{step.number}</span>
                    <strong>{step.title}</strong>
                    <i aria-hidden="true" />
                  </div>
                ))}
              </div>
              <div className="services-visual-bottom">
                PEOPLE <span>×</span> PROCESS <span>×</span> TECHNOLOGY
              </div>
            </div>
            <span className="services-visual-stamp">BUILT AROUND YOU</span>
          </div>
        </div>
      </section>

      <section className="services-capabilities" id="capabilities">
        <div className="services-content-shell">
          <div className="services-section-heading">
            <div>
              <p className="services-section-kicker">ONE PRACTICAL PARTNER</p>
              <h2>What can we help you <em>make possible?</em></h2>
            </div>
            <p>
              Start with the problem. We&apos;ll bring the right mix of people,
              technology, and care to solve it.
            </p>
          </div>
          <div className="services-capability-grid">
            {services.map((service, index) => (
              <article
                className={`services-capability-card services-capability-card-${index + 1}`}
                key={service.title}
              >
                <div className="services-card-art" aria-hidden="true">
                  <span>CAPABILITY / {String(index + 1).padStart(2, "0")}</span>
                  <strong>{serviceMarks[index]}</strong>
                  <i />
                </div>
                <div className="services-card-copy">
                  <div className="services-card-track">
                    <span>{String(index + 1).padStart(2, "0")}</span>
                    {serviceTracks[index]}
                  </div>
                  <h3>{service.title}</h3>
                  <p>{service.description}</p>
                  <details className="services-examples">
                    <summary>What this can include</summary>
                    <p>{service.examples}</p>
                  </details>
                </div>
                <Link
                  className="services-card-link"
                  href={service.slug ? `/services/${service.slug}` : "/contact"}
                  aria-label={`Discuss ${service.title}`}
                >
                  {service.slug ? "View service details" : "Discuss this capability"} <span aria-hidden="true">↗</span>
                </Link>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section className="services-process" aria-labelledby="service-process-title">
        <div className="services-content-shell">
          <div className="services-process-heading">
            <p className="services-section-kicker">FROM PROBLEM TO PROGRESS</p>
            <h2 id="service-process-title">A clear path. <em>No guesswork.</em></h2>
            <p>
              The work is shaped around your goals, your team, and the people
              who will use what we build.
            </p>
          </div>
          <ol className="services-process-steps">
            {deliverySteps.map((step) => (
              <li key={step.number}>
                <span>{step.number}</span>
                <h3>{step.title}</h3>
                <p>{step.description}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <section className="services-final-cta">
        <div className="services-content-shell services-final-cta-inner">
          <div>
            <p className="services-section-kicker">YOUR NEXT STEP STARTS HERE</p>
            <h2>Have a challenge in mind?</h2>
            <p>Tell us what you&apos;re working through. We&apos;ll help you find a practical place to begin.</p>
          </div>
          <div className="services-final-actions">
            <Link className="services-button-primary" href="/#configure">
              Talk through your idea <span aria-hidden="true">↗</span>
            </Link>
            <Link className="services-button-quiet" href="/academy">
              Meet the Future Tech Academy
            </Link>
          </div>
        </div>
      </section>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(serviceCatalogSchema).replace(/</g, "\\u003c"),
        }}
      />
    </main>
  );
}
