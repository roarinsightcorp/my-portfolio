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
    description:
      "Purpose-built systems designed around the way an organization works, rather than forcing its processes into generic software.",
    examples:
      "Business management systems, customer management, e-commerce, booking platforms, learning management systems, internal tools, APIs and database-driven applications.",
  },
  {
    title: "Websites and digital platforms",
    description:
      "Responsive, professional websites and platforms designed to support clear business and organizational goals.",
    examples:
      "Corporate and business websites, portfolios, education sites, online stores, landing pages, content platforms and custom web applications.",
  },
  {
    title: "Artificial intelligence and machine learning",
    description:
      "Practical AI planned around a defined use case, with a focus on useful outcomes rather than adding technology for its own sake.",
    examples:
      "AI chatbots, customer-support automation, document processing, data analysis, recommendations, computer vision and predictive systems.",
  },
  {
    title: "Business and workflow automation",
    description:
      "Connected tools, processes and data that reduce repetitive manual work, avoid preventable errors and help teams execute faster.",
    examples:
      "Lead capture, customer onboarding, notifications, reporting, CRM and recruitment workflows, data synchronization and document processing.",
  },
  {
    title: "Cybersecurity and digital protection",
    description:
      "Security-aware technology design that considers identity, access and protection from the start of a project.",
    examples:
      "Security architecture, authentication, role and permission management, identity systems, threat monitoring and security education.",
  },
  {
    title: "Data science and intelligent analytics",
    description:
      "Transforming data into useful information that organizations can apply to decisions and operations.",
    examples:
      "Data analysis and cleaning, visualization, predictive analytics, business intelligence, data pipelines and reporting systems.",
  },
  {
    title: "IT and technology solutions",
    description:
      "Practical guidance for organizations planning, implementing or improving their technology infrastructure.",
    examples:
      "IT consulting, technology strategy, systems integration, network solutions, digital transformation, support and infrastructure planning.",
  },
  {
    title: "Technology education and training",
    description:
      "Through RoarInsight Future Tech Academy, learners build practical digital skills and learn to create with technology.",
    examples:
      "Digital literacy, programming, web development, AI, robotics, cybersecurity, data science, digital design and STEM projects.",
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
        url: "https://roarinsightcorp.vercel.app/",
      },
    },
  })),
};

export default function ServicesPage() {
  return (
    <main className="commerce-page">
      <header className="commerce-header">
        <Link href="/" className="commerce-brand">
          RoarInsightCorp<span>BUILD THE FUTURE</span>
        </Link>
        <nav aria-label="Main navigation">
          <Link href="/">Home</Link>
          <Link href="/services">Services</Link>
          <Link href="/shop">Digital shop</Link>
          <Link href="/academy">Future Tech Academy</Link>
        </nav>
      </header>
      <section className="commerce-shell">
        <p className="commerce-eyebrow">TECHNOLOGY WITH PURPOSE</p>
        <h1 className="commerce-title">
          Practical technology services for real-world problems.
        </h1>
        <p className="commerce-toolbar">
          RoarInsightCorp works with businesses, organizations, entrepreneurs,
          institutions and individuals to make technology practical and
          transformative. We begin with the problem, then shape an appropriate
          solution that can grow with the people who use it.
        </p>
        <div className="commerce-product-grid">
          {services.map((service, index) => (
            <article className="commerce-product-card" key={service.title}>
              <div className="commerce-product-copy">
                <span className="commerce-product-category">
                  SERVICE {String(index + 1).padStart(2, "0")}
                </span>
                <h2>{service.title}</h2>
                <p>{service.description}</p>
                <p>
                  <strong>Examples:</strong> {service.examples}
                </p>
              </div>
            </article>
          ))}
        </div>
        <section aria-labelledby="service-process-title">
          <p className="commerce-eyebrow">FROM PROBLEM TO WORKING SOLUTION</p>
          <h2 id="service-process-title" className="commerce-title">
            A considered process, from discovery to ongoing improvement.
          </h2>
          <p>
            Our approach moves through discovery, research and analysis,
            strategy, design, development, testing, deployment, and support.
            The scope is shaped around each client&apos;s requirements.
          </p>
        </section>
        <p>
          <Link className="commerce-button" href="/#configure">
            Discuss a project
          </Link>{" "}
          <Link className="commerce-text-link" href="/academy">
            Explore Future Tech Academy
          </Link>
        </p>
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
