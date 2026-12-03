import { PricingModel, PrismaClient } from "../../generated/prisma/client";

type PackageSeed = {
  slug: string;
  name: string;
  positioning: string;
  priceNgn?: number | null;
  priceUsd?: number | null;
  isStartingPrice?: boolean;
  isCustomQuote?: boolean;
  pricingNote?: string;
};

type AddonSeed = {
  slug: string;
  name: string;
  priceNgn: number;
  priceUsd: number;
  pricingModel: PricingModel;
  isStartingPrice?: boolean;
  billingLabel?: string;
};

type SolutionSeed = {
  code: string;
  slug: string;
  name: string;
  tagline: string;
  coreFeatures: string[];
  notes: string;
  packages: PackageSeed[];
  addons: AddonSeed[];
};

const solutions: SolutionSeed[] = [
  {
    code: "01",
    slug: "hotel-management-system",
    name: "Hotel Management System",
    tagline: "Run rooms, reservations, guests, operations and revenue from one platform.",
    coreFeatures: [
      "User accounts, roles & permissions",
      "Hotel/property setup",
      "Room & room-type management",
      "Reservations & availability",
      "Guest profiles & stay history",
      "Check-in / check-out workflow",
      "Basic billing & payment records",
      "Dashboard & operational reports",
      "Notifications",
      "Audit-ready activity records",
    ],
    notes: "AI, cloud, messaging, payment gateway, hosting, licensing and other third-party consumption fees may be charged separately.",
    packages: [
      { slug: "starter", name: "Starter", positioning: "Core capabilities", priceNgn: 1500000, priceUsd: 1050 },
      { slug: "professional", name: "Professional", positioning: "Expanded operational capability", priceNgn: 2500000, priceUsd: 1750 },
      { slug: "enterprise", name: "Enterprise", positioning: "Scale / custom deployment", priceNgn: 4000000, priceUsd: 2800, isStartingPrice: true },
    ],
    addons: [
      { slug: "housekeeping-management", name: "Housekeeping Management", priceNgn: 250000, priceUsd: 175, pricingModel: PricingModel.ONE_TIME, billingLabel: "One-time" },
      { slug: "restaurant-pos", name: "Restaurant / POS", priceNgn: 450000, priceUsd: 315, pricingModel: PricingModel.ONE_TIME, billingLabel: "One-time" },
      { slug: "inventory-stock", name: "Inventory & Stock", priceNgn: 350000, priceUsd: 245, pricingModel: PricingModel.ONE_TIME, billingLabel: "One-time" },
      { slug: "staff-payroll-integration", name: "Staff & Payroll Integration", priceNgn: 400000, priceUsd: 280, pricingModel: PricingModel.ONE_TIME, billingLabel: "One-time" },
      { slug: "online-booking-portal", name: "Online Booking Portal", priceNgn: 300000, priceUsd: 210, pricingModel: PricingModel.ONE_TIME, billingLabel: "One-time" },
      { slug: "ai-concierge-guest-assistant", name: "AI Concierge / Guest Assistant", priceNgn: 650000, priceUsd: 455, pricingModel: PricingModel.SETUP_PLUS_USAGE, billingLabel: "Setup + AI usage" },
      { slug: "advanced-analytics", name: "Advanced Analytics", priceNgn: 300000, priceUsd: 210, pricingModel: PricingModel.ONE_TIME, billingLabel: "One-time" },
      { slug: "whatsapp-notifications", name: "WhatsApp Notifications", priceNgn: 200000, priceUsd: 140, pricingModel: PricingModel.SETUP_PLUS_USAGE, billingLabel: "Setup + provider fees" },
    ],
  },
  {
    code: "02",
    slug: "corporate-website-digital-business-platform",
    name: "Corporate Website & Digital Business Platform",
    tagline: "A professional company presence with services, content, education and business operations.",
    coreFeatures: [
      "Responsive corporate website",
      "Company profile & service pages",
      "CMS / content management",
      "Projects / portfolio",
      "Contact & enquiry forms",
      "SEO-ready page structure",
      "Media management",
      "Admin dashboard",
      "Basic analytics",
      "Security & deployment configuration",
    ],
    notes: "AI, cloud, messaging, payment gateway, hosting and other third-party consumption fees may be charged separately.",
    packages: [
      { slug: "business", name: "Business", positioning: "Core + business features", priceNgn: 600000, priceUsd: 420 },
      { slug: "professional", name: "Professional", positioning: "Expanded operational capability", priceNgn: 1200000, priceUsd: 840 },
      { slug: "digital-business-platform", name: "Digital Business Platform", positioning: "Portal, LMS and custom integrations", priceNgn: 2500000, priceUsd: 1750, isStartingPrice: true },
    ],
    addons: [
      { slug: "tech-academy-lms", name: "Tech Academy / LMS", priceNgn: 750000, priceUsd: 525, pricingModel: PricingModel.ONE_TIME, billingLabel: "One-time" },
      { slug: "it-services-catalogue", name: "IT Services Catalogue", priceNgn: 250000, priceUsd: 175, pricingModel: PricingModel.ONE_TIME, billingLabel: "One-time" },
      { slug: "agriculture-services-section", name: "Agriculture Services Section", priceNgn: 200000, priceUsd: 140, pricingModel: PricingModel.ONE_TIME, billingLabel: "One-time" },
      { slug: "renewable-energy-services", name: "Renewable Energy Services", priceNgn: 200000, priceUsd: 140, pricingModel: PricingModel.ONE_TIME, billingLabel: "One-time" },
      { slug: "educational-services-portal", name: "Educational Services Portal", priceNgn: 350000, priceUsd: 245, pricingModel: PricingModel.ONE_TIME, billingLabel: "One-time" },
      { slug: "online-payments", name: "Online Payments", priceNgn: 200000, priceUsd: 140, pricingModel: PricingModel.ONE_TIME, billingLabel: "Setup" },
      { slug: "customer-portal", name: "Customer Portal", priceNgn: 450000, priceUsd: 315, pricingModel: PricingModel.ONE_TIME, billingLabel: "One-time" },
      { slug: "multilingual-content", name: "Multilingual Content", priceNgn: 250000, priceUsd: 175, pricingModel: PricingModel.ONE_TIME, billingLabel: "One-time" },
    ],
  },
  {
    code: "03",
    slug: "medical-condition-imaging-diagnosis-detection-system",
    name: "Medical Condition Imaging Diagnosis & Detection System",
    tagline: "AI-assisted medical image analysis and structured diagnostic decision support.",
    coreFeatures: [
      "Secure user authentication & roles",
      "Patient / case management",
      "Medical image upload & management",
      "Image preprocessing pipeline",
      "AI model inference",
      "Condition detection / classification",
      "Confidence / probability reporting",
      "Case history & result tracking",
      "Structured reports",
      "Audit trail & access controls",
    ],
    notes: "Regulated or high-risk deployments require a formal discovery and validation process.",
    packages: [
      { slug: "prototype-research", name: "Prototype / Research", positioning: "Research / demonstration", priceNgn: 2500000, priceUsd: 1750, isStartingPrice: true },
      { slug: "clinical-pilot", name: "Clinical Pilot", positioning: "Pilot deployment + workflows", priceNgn: 5000000, priceUsd: 3500, isStartingPrice: true },
      { slug: "enterprise", name: "Enterprise", positioning: "Scale / custom deployment", isCustomQuote: true },
    ],
    addons: [
      { slug: "multi-model-ai-pipeline", name: "Multi-model AI Pipeline", priceNgn: 1500000, priceUsd: 1050, pricingModel: PricingModel.ONE_TIME, billingLabel: "One-time" },
      { slug: "dicom-pacs-integration", name: "DICOM / PACS Integration", priceNgn: 1200000, priceUsd: 840, pricingModel: PricingModel.PER_INTEGRATION, billingLabel: "Integration" },
      { slug: "clinician-review-workflow", name: "Clinician Review Workflow", priceNgn: 650000, priceUsd: 455, pricingModel: PricingModel.ONE_TIME, billingLabel: "One-time" },
      { slug: "advanced-reporting", name: "Advanced Reporting", priceNgn: 450000, priceUsd: 315, pricingModel: PricingModel.ONE_TIME, billingLabel: "One-time" },
      { slug: "research-dataset-management", name: "Research Dataset Management", priceNgn: 750000, priceUsd: 525, pricingModel: PricingModel.ONE_TIME, billingLabel: "One-time" },
      { slug: "model-monitoring", name: "Model Monitoring", priceNgn: 800000, priceUsd: 560, pricingModel: PricingModel.ONE_TIME, billingLabel: "One-time" },
      { slug: "cloud-ai-inference", name: "Cloud AI Inference", priceNgn: 150000, priceUsd: 105, pricingModel: PricingModel.MONTHLY, isStartingPrice: true, billingLabel: "Monthly + usage" },
    ],
  },
  {
    code: "04",
    slug: "ai-customer-support-chatbot",
    name: "AI Customer Support Chatbot",
    tagline: "Automate customer conversations while keeping humans in the loop.",
    coreFeatures: [
      "AI conversational assistant",
      "Knowledge base ingestion",
      "Website chat widget",
      "Conversation history",
      "FAQ / intent handling",
      "Human escalation",
      "Admin dashboard",
      "Basic conversation analytics",
      "Role-based access",
      "Prompt / response configuration",
    ],
    notes: "AI LLM usage and messaging provider fees are billed separately based on usage.",
    packages: [
      { slug: "starter", name: "Starter", positioning: "Core capabilities", priceNgn: 350000, priceUsd: 245, pricingNote: "setup + usage" },
      { slug: "business", name: "Business", positioning: "Core + business features", priceNgn: 900000, priceUsd: 630, pricingNote: "setup + usage" },
      { slug: "enterprise", name: "Enterprise", positioning: "Scale / custom deployment", priceNgn: 2000000, priceUsd: 1400, isStartingPrice: true },
    ],
    addons: [
      { slug: "whatsapp-integration", name: "WhatsApp Integration", priceNgn: 350000, priceUsd: 245, pricingModel: PricingModel.SETUP_PLUS_USAGE, billingLabel: "Setup + provider fees" },
      { slug: "email-support-agent", name: "Email Support Agent", priceNgn: 450000, priceUsd: 315, pricingModel: PricingModel.SETUP_PLUS_USAGE, billingLabel: "Setup + usage" },
      { slug: "crm-helpdesk-integration", name: "CRM / Helpdesk Integration", priceNgn: 500000, priceUsd: 350, pricingModel: PricingModel.PER_INTEGRATION, billingLabel: "Integration" },
      { slug: "voice-ai", name: "Voice AI", priceNgn: 800000, priceUsd: 560, pricingModel: PricingModel.SETUP_PLUS_USAGE, isStartingPrice: true, billingLabel: "Setup + usage" },
      { slug: "rag-private-knowledge-base", name: "RAG / Private Knowledge Base", priceNgn: 650000, priceUsd: 455, pricingModel: PricingModel.ONE_TIME, billingLabel: "Setup" },
      { slug: "ai-agent-workflows", name: "AI Agent Workflows", priceNgn: 900000, priceUsd: 630, pricingModel: PricingModel.CUSTOM, isStartingPrice: true, billingLabel: "Custom" },
      { slug: "advanced-analytics", name: "Advanced Analytics", priceNgn: 300000, priceUsd: 210, pricingModel: PricingModel.ONE_TIME, billingLabel: "One-time" },
    ],
  },
  {
    code: "05",
    slug: "ai-blockchain-fraud-defense-security-system",
    name: "AI Blockchain Fraud Defense & Security System",
    tagline: "Detect suspicious transactions, wallet activity and fraud patterns with AI-assisted security analytics.",
    coreFeatures: [
      "User / organization management",
      "Transaction / event ingestion",
      "Risk scoring",
      "Rule-based fraud detection",
      "AI anomaly detection",
      "Alert management",
      "Case / incident tracking",
      "Security dashboard",
      "Audit logs",
      "Reporting",
    ],
    notes: "Regulated or high-risk deployments require a formal discovery and validation process.",
    packages: [
      { slug: "proof-of-concept", name: "Proof of Concept", positioning: "Research / demonstration", priceNgn: 3000000, priceUsd: 2100, isStartingPrice: true },
      { slug: "business-security", name: "Business Security", positioning: "Operational security", priceNgn: 6000000, priceUsd: 4200, isStartingPrice: true },
      { slug: "enterprise-defense", name: "Enterprise Defense", positioning: "Custom architecture", isCustomQuote: true },
    ],
    addons: [
      { slug: "blockchain-network-integration", name: "Blockchain Network Integration", priceNgn: 1200000, priceUsd: 840, pricingModel: PricingModel.PER_INTEGRATION, isStartingPrice: true, billingLabel: "Per integration" },
      { slug: "wallet-risk-intelligence", name: "Wallet Risk Intelligence", priceNgn: 1000000, priceUsd: 700, pricingModel: PricingModel.ONE_TIME, billingLabel: "One-time" },
      { slug: "graph-transaction-analysis", name: "Graph / Transaction Analysis", priceNgn: 1200000, priceUsd: 840, pricingModel: PricingModel.ONE_TIME, billingLabel: "One-time" },
      { slug: "real-time-streaming", name: "Real-time Streaming", priceNgn: 1000000, priceUsd: 700, pricingModel: PricingModel.ONE_TIME, billingLabel: "One-time" },
      { slug: "advanced-ml-models", name: "Advanced ML Models", priceNgn: 1500000, priceUsd: 1050, pricingModel: PricingModel.ONE_TIME, billingLabel: "One-time" },
      { slug: "siem-security-integration", name: "SIEM / Security Integration", priceNgn: 800000, priceUsd: 560, pricingModel: PricingModel.PER_INTEGRATION, billingLabel: "Integration" },
    ],
  },
  {
    code: "06",
    slug: "e-commerce-platform",
    name: "E-Commerce Platform",
    tagline: "Sell products online with catalog, checkout, orders, payments and operational tools.",
    coreFeatures: [
      "Product catalogue",
      "Categories & search",
      "Product detail pages",
      "Shopping cart",
      "Checkout",
      "Order management",
      "Customer accounts",
      "Payment integration",
      "Discount / coupon foundation",
      "Admin dashboard",
    ],
    notes: "Payment gateway transaction fees and hosting are billed separately.",
    packages: [
      { slug: "starter-store", name: "Starter Store", positioning: "Core online store", priceNgn: 900000, priceUsd: 630 },
      { slug: "professional-store", name: "Professional Store", positioning: "Store + operational tools", priceNgn: 1800000, priceUsd: 1260 },
      { slug: "marketplace", name: "Marketplace", positioning: "Multi-vendor / advanced commerce", priceNgn: 3500000, priceUsd: 2450, isStartingPrice: true },
    ],
    addons: [
      { slug: "inventory-management", name: "Inventory Management", priceNgn: 350000, priceUsd: 245, pricingModel: PricingModel.ONE_TIME, billingLabel: "One-time" },
      { slug: "multi-vendor-marketplace", name: "Multi-vendor Marketplace", priceNgn: 1200000, priceUsd: 840, pricingModel: PricingModel.ONE_TIME, billingLabel: "One-time" },
      { slug: "shipping-integration", name: "Shipping Integration", priceNgn: 400000, priceUsd: 280, pricingModel: PricingModel.PER_INTEGRATION, billingLabel: "Integration" },
      { slug: "reviews-ratings", name: "Reviews & Ratings", priceNgn: 200000, priceUsd: 140, pricingModel: PricingModel.ONE_TIME, billingLabel: "One-time" },
      { slug: "ai-recommendations", name: "AI Recommendations", priceNgn: 700000, priceUsd: 490, pricingModel: PricingModel.SETUP_PLUS_USAGE, billingLabel: "Setup + usage" },
      { slug: "abandoned-cart-recovery", name: "Abandoned Cart Recovery", priceNgn: 250000, priceUsd: 175, pricingModel: PricingModel.ONE_TIME, billingLabel: "One-time" },
      { slug: "customer-loyalty", name: "Customer Loyalty", priceNgn: 450000, priceUsd: 315, pricingModel: PricingModel.ONE_TIME, billingLabel: "One-time" },
      { slug: "advanced-analytics", name: "Advanced Analytics", priceNgn: 350000, priceUsd: 245, pricingModel: PricingModel.ONE_TIME, billingLabel: "One-time" },
    ],
  },
  {
    code: "07",
    slug: "professional-portfolio-personal-brand-site",
    name: "Professional Portfolio & Personal Brand Site",
    tagline: "Showcase projects, expertise, publications, services and credibility.",
    coreFeatures: [
      "Responsive portfolio website",
      "About / profile section",
      "Projects / case studies",
      "Services",
      "Contact forms",
      "Blog / articles",
      "SEO foundations",
      "Social links",
      "Media / image management",
      "Deployment configuration",
    ],
    notes: "Third-party hosting, email, or AI usage fees billed separately.",
    packages: [
      { slug: "portfolio", name: "Portfolio", positioning: "Professional portfolio", priceNgn: 300000, priceUsd: 210 },
      { slug: "professional-brand", name: "Professional Brand", positioning: "Brand + content", priceNgn: 650000, priceUsd: 455 },
      { slug: "creator-platform", name: "Creator Platform", positioning: "Brand + products + learning", priceNgn: 1200000, priceUsd: 840, isStartingPrice: true },
    ],
    addons: [
      { slug: "cms-dashboard", name: "CMS Dashboard", priceNgn: 250000, priceUsd: 175, pricingModel: PricingModel.ONE_TIME, billingLabel: "One-time" },
      { slug: "newsletter", name: "Newsletter", priceNgn: 200000, priceUsd: 140, pricingModel: PricingModel.ONE_TIME, billingLabel: "Setup" },
      { slug: "booking-appointment-system", name: "Booking / Appointment System", priceNgn: 300000, priceUsd: 210, pricingModel: PricingModel.ONE_TIME, billingLabel: "One-time" },
      { slug: "digital-products", name: "Digital Products", priceNgn: 450000, priceUsd: 315, pricingModel: PricingModel.ONE_TIME, billingLabel: "One-time" },
      { slug: "course-learning-section", name: "Course / Learning Section", priceNgn: 600000, priceUsd: 420, pricingModel: PricingModel.ONE_TIME, billingLabel: "One-time" },
      { slug: "ai-personal-assistant", name: "AI Personal Assistant", priceNgn: 500000, priceUsd: 350, pricingModel: PricingModel.SETUP_PLUS_USAGE, billingLabel: "Setup + usage" },
    ],
  },
  {
    code: "08",
    slug: "ai-web-email-monitoring-system",
    name: "AI Web & Email Monitoring System",
    tagline: "Monitor websites, inboxes and digital signals, then surface meaningful changes automatically.",
    coreFeatures: [
      "Monitored website management",
      "Scheduled checks",
      "Change detection",
      "Email monitoring",
      "Alert rules",
      "Notification engine",
      "Monitoring history",
      "Dashboard",
      "User roles",
      "Basic analytics",
    ],
    notes: "AI LLM usage and external notification fees billed separately.",
    packages: [
      { slug: "starter", name: "Starter", positioning: "Core capabilities", priceNgn: 250000, priceUsd: 175, pricingNote: "setup + usage" },
      { slug: "business", name: "Business", positioning: "Core + business features", priceNgn: 750000, priceUsd: 525, pricingNote: "setup + usage" },
      { slug: "enterprise", name: "Enterprise", positioning: "Scale / custom deployment", priceNgn: 1800000, priceUsd: 1260, isStartingPrice: true },
    ],
    addons: [
      { slug: "ai-change-summarization", name: "AI Change Summarization", priceNgn: 400000, priceUsd: 280, pricingModel: PricingModel.SETUP_PLUS_USAGE, billingLabel: "Setup + usage" },
      { slug: "semantic-change-detection", name: "Semantic Change Detection", priceNgn: 650000, priceUsd: 455, pricingModel: PricingModel.SETUP_PLUS_USAGE, billingLabel: "Setup + usage" },
      { slug: "slack-teams-integration", name: "Slack / Teams Integration", priceNgn: 200000, priceUsd: 140, pricingModel: PricingModel.PER_INTEGRATION, billingLabel: "Integration" },
      { slug: "webhook-automation", name: "Webhook Automation", priceNgn: 200000, priceUsd: 140, pricingModel: PricingModel.ONE_TIME, billingLabel: "One-time" },
      { slug: "advanced-email-intelligence", name: "Advanced Email Intelligence", priceNgn: 600000, priceUsd: 420, pricingModel: PricingModel.SETUP_PLUS_USAGE, billingLabel: "Setup + usage" },
      { slug: "multi-tenant-monitoring", name: "Multi-tenant Monitoring", priceNgn: 900000, priceUsd: 630, pricingModel: PricingModel.ONE_TIME, billingLabel: "One-time" },
    ],
  },
  {
    code: "09",
    slug: "ai-network-malware-detection-system",
    name: "AI Network & Malware Detection System",
    tagline: "Detect suspicious network behaviour, malware indicators and security anomalies.",
    coreFeatures: [
      "Network asset management",
      "Event / traffic ingestion",
      "Rule-based detection",
      "AI anomaly detection",
      "Malware indicator management",
      "Alert management",
      "Incident tracking",
      "Security dashboard",
      "Audit logging",
      "Reports",
    ],
    notes: "Regulated or high-risk deployments require formal discovery and validation.",
    packages: [
      { slug: "lab-poc", name: "Lab / POC", positioning: "Research / test environment", priceNgn: 2500000, priceUsd: 1750, isStartingPrice: true },
      { slug: "business-security", name: "Business Security", positioning: "Operational security", priceNgn: 5000000, priceUsd: 3500, isStartingPrice: true },
      { slug: "enterprise", name: "Enterprise", positioning: "Scale / custom deployment", isCustomQuote: true },
    ],
    addons: [
      { slug: "packet-flow-analytics", name: "Packet / Flow Analytics", priceNgn: 1000000, priceUsd: 700, pricingModel: PricingModel.ONE_TIME, billingLabel: "One-time" },
      { slug: "ml-detection-models", name: "ML Detection Models", priceNgn: 1500000, priceUsd: 1050, pricingModel: PricingModel.ONE_TIME, billingLabel: "One-time" },
      { slug: "siem-integration", name: "SIEM Integration", priceNgn: 800000, priceUsd: 560, pricingModel: PricingModel.PER_INTEGRATION, billingLabel: "Integration" },
      { slug: "endpoint-integration", name: "Endpoint Integration", priceNgn: 900000, priceUsd: 630, pricingModel: PricingModel.PER_INTEGRATION, billingLabel: "Integration" },
      { slug: "real-time-streaming", name: "Real-time Streaming", priceNgn: 1000000, priceUsd: 700, pricingModel: PricingModel.ONE_TIME, billingLabel: "One-time" },
      { slug: "threat-intelligence-feeds", name: "Threat Intelligence Feeds", priceNgn: 350000, priceUsd: 245, pricingModel: PricingModel.MONTHLY, isStartingPrice: true, billingLabel: "Monthly / provider dependent" },
    ],
  },
  {
    code: "10",
    slug: "network-transport-defense-system",
    name: "Network Transport Defense System",
    tagline: "Protect network transport with monitoring, policy enforcement and threat-response capabilities.",
    coreFeatures: [
      "Network asset management",
      "Traffic monitoring",
      "Policy management",
      "Access control foundations",
      "Threat event detection",
      "Alerting",
      "Incident records",
      "Security logs",
      "Administrative roles",
      "Operational reporting",
    ],
    notes: "Regulated or high-risk deployments require formal discovery and validation.",
    packages: [
      { slug: "assessment-poc", name: "Assessment / POC", positioning: "Assessment + prototype", priceNgn: 2000000, priceUsd: 1400, isStartingPrice: true },
      { slug: "business-defense", name: "Business Defense", positioning: "Core defense platform", priceNgn: 5000000, priceUsd: 3500, isStartingPrice: true },
      { slug: "enterprise-defense", name: "Enterprise Defense", positioning: "Custom architecture", isCustomQuote: true },
    ],
    addons: [
      { slug: "advanced-traffic-analysis", name: "Advanced Traffic Analysis", priceNgn: 1200000, priceUsd: 840, pricingModel: PricingModel.ONE_TIME, billingLabel: "One-time" },
      { slug: "ai-threat-detection", name: "AI Threat Detection", priceNgn: 1500000, priceUsd: 1050, pricingModel: PricingModel.ONE_TIME, billingLabel: "Setup" },
      { slug: "automated-response", name: "Automated Response", priceNgn: 1000000, priceUsd: 700, pricingModel: PricingModel.ONE_TIME, billingLabel: "One-time" },
      { slug: "siem-soc-integration", name: "SIEM / SOC Integration", priceNgn: 800000, priceUsd: 560, pricingModel: PricingModel.PER_INTEGRATION, billingLabel: "Integration" },
      { slug: "high-availability", name: "High Availability", priceNgn: 1200000, priceUsd: 840, pricingModel: PricingModel.CUSTOM, billingLabel: "Infrastructure" },
      { slug: "custom-network-policy-engine", name: "Custom Network Policy Engine", priceNgn: 1500000, priceUsd: 1050, pricingModel: PricingModel.CUSTOM, isStartingPrice: true, billingLabel: "Custom" },
    ],
  },
];

export async function seedCatalogSolutions(prisma: PrismaClient) {
  console.log("🌱 Seeding 10 Master Customer Catalogue solutions...");

  for (let sIdx = 0; sIdx < solutions.length; sIdx++) {
    const sol = solutions[sIdx];
    const saved = await prisma.solutionTemplate.upsert({
      where: { slug: sol.slug },
      update: {
        code: sol.code,
        name: sol.name,
        tagline: sol.tagline,
        coreFeatures: sol.coreFeatures,
        notes: sol.notes,
        sortOrder: sIdx + 1,
      },
      create: {
        code: sol.code,
        slug: sol.slug,
        name: sol.name,
        tagline: sol.tagline,
        coreFeatures: sol.coreFeatures,
        notes: sol.notes,
        sortOrder: sIdx + 1,
      },
    });

    for (let pIdx = 0; pIdx < sol.packages.length; pIdx++) {
      const pkg = sol.packages[pIdx];
      await prisma.solutionPackage.upsert({
        where: {
          solutionTemplateId_slug: {
            solutionTemplateId: saved.id,
            slug: pkg.slug,
          },
        },
        update: {
          name: pkg.name,
          positioning: pkg.positioning,
          priceNgn: pkg.priceNgn ?? null,
          priceUsd: pkg.priceUsd ?? null,
          isStartingPrice: pkg.isStartingPrice ?? false,
          isCustomQuote: pkg.isCustomQuote ?? false,
          pricingNote: pkg.pricingNote ?? null,
          sortOrder: pIdx + 1,
        },
        create: {
          solutionTemplateId: saved.id,
          slug: pkg.slug,
          name: pkg.name,
          positioning: pkg.positioning,
          priceNgn: pkg.priceNgn ?? null,
          priceUsd: pkg.priceUsd ?? null,
          isStartingPrice: pkg.isStartingPrice ?? false,
          isCustomQuote: pkg.isCustomQuote ?? false,
          pricingNote: pkg.pricingNote ?? null,
          sortOrder: pIdx + 1,
        },
      });
    }

    for (let aIdx = 0; aIdx < sol.addons.length; aIdx++) {
      const addon = sol.addons[aIdx];
      await prisma.solutionAddon.upsert({
        where: {
          solutionTemplateId_slug: {
            solutionTemplateId: saved.id,
            slug: addon.slug,
          },
        },
        update: {
          name: addon.name,
          priceNgn: addon.priceNgn,
          priceUsd: addon.priceUsd,
          pricingModel: addon.pricingModel,
          isStartingPrice: addon.isStartingPrice ?? false,
          billingLabel: addon.billingLabel ?? null,
          sortOrder: aIdx + 1,
        },
        create: {
          solutionTemplateId: saved.id,
          slug: addon.slug,
          name: addon.name,
          priceNgn: addon.priceNgn,
          priceUsd: addon.priceUsd,
          pricingModel: addon.pricingModel,
          isStartingPrice: addon.isStartingPrice ?? false,
          billingLabel: addon.billingLabel ?? null,
          sortOrder: aIdx + 1,
        },
      });
    }
  }

  console.log(`✅ Seeded ${solutions.length} solution templates with packages and add-ons.`);
}
