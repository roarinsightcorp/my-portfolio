export type SeoServicePage = {
  slug: string;
  title: string;
  description: string;
  headline: string;
  intro: string;
  capabilities: string[];
  approach: string[];
  evidence: string;
  evidenceNote?: string;
};

export const seoServicePages: SeoServicePage[] = [
  {
    slug: "ai-machine-learning",
    title: "AI & Machine Learning Solutions in Nigeria | RoarInsightCorp",
    description:
      "Scope practical machine-learning, classification, computer-vision and AI API projects around your problem, available data and operating needs.",
    headline: "AI and machine learning for clearly defined problems.",
    intro:
      "RoarInsightCorp helps businesses, startups and research teams explore and build focused AI systems. We begin with the decision or workflow you want to improve, then assess whether your data and use case support a useful model or prototype.",
    capabilities: [
      "Classification and prediction prototypes for structured data",
      "Computer-vision and image-classification research implementations",
      "AI APIs and structured information extraction",
      "Evaluation of model performance, limitations and practical fit",
    ],
    approach: [
      "Define the problem, intended users and success criteria.",
      "Review available data, quality, privacy needs and constraints.",
      "Build and evaluate a scoped prototype before planning deployment.",
      "Document results and recommend a practical next step.",
    ],
    evidence:
      "Documented work includes a machine-learning phishing URL classifier and an academic histopathology image-classification project. These demonstrate model development and research implementation.",
    evidenceNote:
      "They are not represented as deployed client products or clinical diagnostic tools.",
  },
  {
    slug: "workflow-automation",
    title: "n8n Workflow Automation in Nigeria | RoarInsightCorp",
    description:
      "Connect business tools with n8n workflows, email automation, structured data extraction and integrations across Gmail, Sheets, Drive and PostgreSQL.",
    headline: "Automate repetitive work across the tools you already use.",
    intro:
      "RoarInsightCorp designs practical workflows that move information between business tools, reduce repeated data entry and make routine processes easier to track. We use n8n, APIs and databases where they fit the workflow.",
    capabilities: [
      "Lead collection, enrichment and routing",
      "Email, notification and follow-up workflows",
      "Google Sheets, Drive, Gmail and PostgreSQL integrations",
      "Data synchronization, structured extraction and reporting",
    ],
    approach: [
      "Map the current steps, handoffs and failure points.",
      "Agree which actions should be automated and which need human review.",
      "Build the workflow with clear error handling and useful records.",
      "Test with real scenarios and document how to operate it.",
    ],
    evidence:
      "The documented LinkedIn Hiring Leads & Company Research Engine connects Gmail, n8n, Google Sheets, Google Drive and PostgreSQL to organize hiring signals and company research.",
  },
  {
    slug: "custom-software-development",
    title: "Custom Software Development in Nigeria | RoarInsightCorp",
    description:
      "Build web applications, APIs, dashboards and internal systems around your users and workflows, with clear discovery, scope and technical handover.",
    headline: "Custom software shaped around your real workflow.",
    intro:
      "When off-the-shelf tools do not match how your organization works, RoarInsightCorp can help plan and build a focused web application or digital system. We clarify the users, data, integrations and operating needs before choosing what to build.",
    capabilities: [
      "Business portals, dashboards and internal tools",
      "Backend APIs, authentication and role-based access",
      "Database-backed web applications and digital platforms",
      "Third-party integrations, deployment planning and handover",
    ],
    approach: [
      "Understand the business goal and the people using the system.",
      "Define the core workflow, data model and integrations.",
      "Build and review the smallest useful version against agreed requirements.",
      "Prepare deployment, documentation and a support plan appropriate to scope.",
    ],
    evidence:
      "The documented engineering work includes repeated implementation with Next.js, backend APIs, authentication, Prisma and PostgreSQL across web and digital-system projects.",
  },
  {
    slug: "data-processing",
    title: "Data Cleaning & Processing Services in Nigeria | RoarInsightCorp",
    description:
      "Clean, classify and organize messy files or records with Python data workflows, metadata extraction, duplicate checks and structured exports.",
    headline: "Turn disorganized records into usable data.",
    intro:
      "RoarInsightCorp helps organizations prepare inconsistent files and datasets for search, reporting and day-to-day use. Work can include cleaning, classification, metadata extraction, duplicate detection and structured exports.",
    capabilities: [
      "Data cleaning, normalization and validation",
      "File classification and metadata extraction",
      "Duplicate detection and manual-review queues",
      "Structured CSV or spreadsheet exports for follow-on use",
    ],
    approach: [
      "Inspect a representative sample and agree on the desired output.",
      "Define classification rules and exceptions for human review.",
      "Process the data and report on records that need attention.",
      "Deliver organized outputs and explain how to repeat the workflow.",
    ],
    evidence:
      "A documented catalogue-processing project cleaned and organized more than 17,000 digital media records by standardizing filenames, extracting date metadata, detecting duplicates and producing structured indexes.",
  },
  {
    slug: "cybersecurity-detection-protection",
    title: "Cybersecurity & Threat Detection in Nigeria | RoarInsightCorp",
    description:
      "Review application and workflow risks, improve security visibility, and explore practical detection and response improvements for your organization.",
    headline: "See security risks more clearly. Plan the next step.",
    intro:
      "RoarInsightCorp helps teams review digital workflows and identify practical security improvements. We begin with your systems, users and operating constraints, then focus the work on risks that matter to your business.",
    capabilities: [
      "Security reviews for web applications and business workflows",
      "Threat and phishing detection prototypes",
      "Authentication, access-control and configuration reviews",
      "Prioritized recommendations and practical remediation planning",
    ],
    approach: [
      "Agree on the systems, users and questions in scope.",
      "Review the relevant workflows, controls and available evidence.",
      "Explain findings by likelihood, impact and practical next action.",
      "Document a focused improvement plan for your team.",
    ],
    evidence:
      "Documented project work includes a machine-learning phishing URL detection platform combining multiple classifiers with an AWS inference architecture.",
    evidenceNote:
      "This demonstrates implementation experience and is not a claim of a certified security audit or a deployed client product.",
  },
];

export function getSeoServicePage(slug: string) {
  return seoServicePages.find((page) => page.slug === slug);
}
