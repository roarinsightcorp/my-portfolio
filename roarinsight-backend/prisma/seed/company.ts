import { EvidenceLevel, PrismaClient } from "../../generated/prisma/client";

export async function seedCompanyAndPortfolio(prisma: PrismaClient) {
  console.log("🌱 Seeding RoarInsightCorp profile, services, and portfolio...");

  const socialLinks = {
    linkedin: "https://www.linkedin.com/in/daniel-akinyemi-51551531b/",
    instagram: "https://www.instagram.com/roarinsight",
    facebook: "https://www.facebook.com/profile.php?id=61575060407792",
    tiktok: "https://www.tiktok.com/@roarnml",
    youtube: "https://www.youtube.com/channel/UCuGXLYQx9YOqlFG8rTEnBmg",
  };

  await prisma.companyProfile.upsert({
    where: { brandName: "RoarInsightCorp" },
    update: { socialLinks, website: "https://roarinsightcorp.com/" },
    create: {
      brandName: "RoarInsightCorp",
      tagline:
        "RoarInsightCorp builds technology, empowers people, and transforms ideas into impact.",
      campaignSlogan: "BUILD THE FUTURE. DON'T JUST USE IT.",
      mission:
        "To make powerful technology accessible, practical, and transformative by building intelligent solutions, empowering people with digital skills, and helping organizations use technology to achieve more.",
      vision:
        "To become a leading Global technology and innovation brand building solutions, people, and ideas that compete globally.",
      philosophy:
        "Technology should not just look impressive. It should solve problems, create value, improve efficiency, and open new possibilities.",
      shortSummary:
        "RoarInsightCorp is a technology and innovation company building intelligent digital solutions, empowering people through technology education, and helping businesses use technology to solve real-world problems.",
      website: "https://roarinsightcorp.com/",
      email: "roarinsight.corp@gmail.com",
      phone: "+234 907 573 4956",
      whatsapp: "+234 907 573 4956",
      location: "Nigeria",
      socialLinks,
      serviceProcess: [
        { step: "01", title: "Discovery", summary: "Understand the client, goals, challenges, and existing processes." },
        { step: "02", title: "Research & Analysis", summary: "Analyze the problem, existing systems, users, workflows, and available technology." },
        { step: "03", title: "Strategy", summary: "Define the technology strategy across software, AI, automation, web, data, and security." },
        { step: "04", title: "Design", summary: "Design user experience, system architecture, workflows, interfaces, and data structure." },
        { step: "05", title: "Development", summary: "Build scalable, maintainable, and secure systems." },
        { step: "06", title: "Testing", summary: "Validate bugs, security, usability, and performance." },
        { step: "07", title: "Deployment", summary: "Deploy into production with monitoring and configuration." },
        { step: "08", title: "Support & Improvement", summary: "Provide ongoing maintenance, optimization, and enhancements." },
      ],
      targetAudiences: [
        "Businesses & Organizations (Startups, SMEs, NGOs, Institutions)",
        "Entrepreneurs & Startups",
        "Educational Institutions & Young People",
        "Professionals & Organizations Seeking Digital Transformation",
      ],
    },
  });

  const services = [
    {
      slug: "custom-software-development",
      title: "Custom Software Development",
      domain: "Software Engineering",
      shortSummary:
        "Custom software systems, APIs, dashboards, and database-driven platforms tailored to your workflow.",
      description:
        "We design and develop custom business management systems, enterprise applications, booking/reservation systems, e-commerce platforms, learning management systems, and custom REST APIs using TypeScript, NestJS, Next.js, Python/FastAPI, Prisma, and PostgreSQL.",
      deliverables: [
        "Responsive web applications",
        "Admin dashboards",
        "Authentication & RBAC systems",
        "Custom REST APIs & backend systems",
        "PostgreSQL & Prisma database integration",
      ],
      skills: ["NestJS", "Next.js", "TypeScript", "FastAPI", "Prisma", "PostgreSQL"],
      targetIndustries: ["SMEs", "Startups", "Education", "Hospitality", "Commerce"],
      evidenceLevel: EvidenceLevel.STRONGLY_SUPPORTED,
      isCommercialCore: true,
      sortOrder: 1,
    },
    {
      slug: "website-digital-platform-development",
      title: "Website & Digital Platform Development",
      domain: "Web Platforms",
      shortSummary:
        "Modern, responsive websites, portfolios, landing pages, and content-driven digital platforms.",
      description:
        "Corporate websites, business websites, portfolio websites, educational portals, e-commerce storefronts, and custom web applications designed for both aesthetics and measurable business outcomes.",
      deliverables: [
        "Corporate & business websites",
        "CMS & blog platforms",
        "Portfolio & personal brand sites",
        "SEO-ready structure & deployment",
      ],
      skills: ["Next.js", "React", "Tailwind CSS", "TypeScript"],
      targetIndustries: ["Businesses", "Creators", "Schools", "NGOs"],
      evidenceLevel: EvidenceLevel.VERIFIED,
      isCommercialCore: true,
      sortOrder: 2,
    },
    {
      slug: "artificial-intelligence-machine-learning",
      title: "Artificial Intelligence & Machine Learning",
      domain: "Artificial Intelligence",
      shortSummary:
        "Practical ML classification, computer vision, predictive systems, and AI decision-support APIs.",
      description:
        "Development of practical machine-learning systems for classification, prediction, phishing/anomaly detection, medical image research pipelines, and AI inference APIs.",
      deliverables: [
        "Dataset preparation & feature engineering",
        "ML/DL model training & evaluation",
        "Computer vision pipelines",
        "AI inference APIs & documentation",
      ],
      skills: ["Python", "Scikit-Learn", "PyTorch", "TensorFlow", "OpenCV", "XGBoost", "FastAPI"],
      targetIndustries: ["Startups", "Research Organisations", "Cybersecurity", "Healthcare AI Research"],
      evidenceLevel: EvidenceLevel.VERIFIED,
      isCommercialCore: true,
      sortOrder: 3,
    },
    {
      slug: "business-workflow-automation",
      title: "Business & Workflow Automation",
      domain: "Business Automation",
      shortSummary:
        "Connect tools, emails, spreadsheets, databases, and AI into reliable automated workflows.",
      description:
        "Design and implementation of n8n and API-driven workflows for email extraction, lead intelligence, Google Sheets/Drive integration, PostgreSQL storage, and human-in-the-loop approvals.",
      deliverables: [
        "n8n workflow architecture",
        "Email & Gmail automation",
        "Lead extraction & CRM workflows",
        "Google Workspace & PostgreSQL sync",
      ],
      skills: ["n8n", "Gmail API", "Google Sheets", "Google Drive", "PostgreSQL", "Docker", "HTTP APIs"],
      targetIndustries: ["SMEs", "Recruitment Firms", "Agencies", "Research Teams"],
      evidenceLevel: EvidenceLevel.VERIFIED,
      isCommercialCore: true,
      sortOrder: 4,
    },
    {
      slug: "cybersecurity-detection-protection",
      title: "Cybersecurity & Digital Protection",
      domain: "Cybersecurity Applications",
      shortSummary:
        "Defensive security architecture, RBAC/IAM, phishing detection, threat monitoring, and security dashboards.",
      description:
        "Security-first application architecture, authentication & RBAC systems, phishing URL detection, network traffic monitoring concepts, and vulnerability asset dashboards.",
      deliverables: [
        "Authentication & RBAC architecture",
        "Phishing & anomaly detection tools",
        "Asset & vulnerability tracking dashboards",
        "Audit logging & monitoring",
      ],
      skills: ["Python", "Scapy", "FastAPI", "Next.js", "PostgreSQL", "JWT"],
      targetIndustries: ["SMEs", "Cybersecurity Teams", "Fintech", "Organizations"],
      evidenceLevel: EvidenceLevel.STRONGLY_SUPPORTED,
      isCommercialCore: false,
      sortOrder: 5,
    },
    {
      slug: "data-science-intelligent-analytics",
      title: "Data Science & Intelligent Analytics",
      domain: "Data & Analytics",
      shortSummary:
        "Transform raw records, files, and datasets into clean, searchable, structured information.",
      description:
        "Data cleaning, metadata extraction, regex classification, duplicate detection, spreadsheet/media archive processing, and analytics dashboards.",
      deliverables: [
        "Data cleaning & normalization",
        "Metadata & regex classification",
        "Structured exports (CSV/JSON/DB)",
        "Analytics & KPI dashboards",
      ],
      skills: ["Python", "Pandas", "NumPy", "SQL", "Regex"],
      targetIndustries: ["Media Archives", "Churches", "Educational Institutions", "Research Teams"],
      evidenceLevel: EvidenceLevel.VERIFIED,
      isCommercialCore: true,
      sortOrder: 6,
    },
    {
      slug: "it-technology-solutions",
      title: "IT & Technology Solutions",
      domain: "IT & Systems",
      shortSummary:
        "Practical technology strategy, systems integration, Docker/WSL environments, and troubleshooting.",
      description:
        "IT consulting, systems integration, infrastructure troubleshooting, environment setup (Docker, Windows/WSL, networking), and technical advisory.",
      deliverables: [
        "Technology audits & advisory",
        "Systems integration",
        "Local/containerized environment setup",
        "Technical troubleshooting",
      ],
      skills: ["Docker", "Linux", "Windows", "Git", "Networking"],
      targetIndustries: ["SMEs", "Startups", "Schools"],
      evidenceLevel: EvidenceLevel.VERIFIED,
      isCommercialCore: false,
      sortOrder: 7,
    },
    {
      slug: "technology-education-training",
      title: "Technology Education & Training",
      domain: "RoarInsight Future Tech Academy",
      shortSummary:
        "Practical coding, Python, AI, web development, and cybersecurity education and curriculum design.",
      description:
        "Through RoarInsight Future Tech Academy, we provide structured technical education for young learners (ages 8–15), students, and organizations—turning technology consumers into creators.",
      deliverables: [
        "Structured technology curriculum",
        "Python & AI workshops",
        "Web & cybersecurity fundamentals",
        "Educational platform requirements",
      ],
      skills: ["Python Instruction", "Curriculum Design", "AI Workshops", "STEM Projects"],
      targetIndustries: ["Schools", "Academies", "Parents", "NGOs", "EdTech"],
      evidenceLevel: EvidenceLevel.STRONGLY_SUPPORTED,
      isCommercialCore: true,
      sortOrder: 8,
    },
  ];

  for (const service of services) {
    await prisma.serviceOffering.upsert({
      where: { slug: service.slug },
      update: service,
      create: service,
    });
  }

  const projects = [
    {
      slug: "ai-phishing-detection-platform",
      title: "AI Phishing Detection Platform",
      category: "Cybersecurity",
      projectStatus: "Completed",
      evidenceLevel: EvidenceLevel.VERIFIED,
      summary:
        "Machine-learning phishing URL detection pipeline combining Scikit-Learn, XGBoost, Random Forest, MLP, and Voting Classifier with AWS inference architecture.",
      problem:
        "Users and organizations face rising phishing URL attacks that evade static blocklists.",
      solution:
        "Engineered URL features and trained an ensemble ML classifier deployed via AWS SageMaker, Lambda, API Gateway, S3, and DynamoDB.",
      architecture:
        "Dataset -> S3 -> SageMaker -> Trained Model -> Lambda -> API Gateway -> DynamoDB",
      stack: ["Python", "Pandas", "NumPy", "Scikit-Learn", "XGBoost", "AWS S3", "SageMaker", "Lambda", "API Gateway", "DynamoDB"],
      features: ["URL feature extraction", "Ensemble voting classifier", "Serverless API inference"],
      results: ["Verified ML model evaluation & cloud architecture"],
      featured: true,
      published: true,
      sortOrder: 1,
    },
    {
      slug: "linkedin-hiring-leads-research-engine",
      title: "LinkedIn Hiring Leads & Company Research Engine",
      category: "Automation",
      projectStatus: "Operational Development",
      evidenceLevel: EvidenceLevel.VERIFIED,
      summary:
        "Automated n8n workflow engine extracting hiring leads from Gmail, storing structured company intelligence in PostgreSQL, Google Sheets, and Google Drive.",
      problem:
        "Manual lead review and company research across emails and spreadsheets is slow and error-prone.",
      solution:
        "Built an end-to-end n8n automation connecting Gmail API, structured AI outputs, Google Sheets, Google Drive, and PostgreSQL inside Docker.",
      architecture: "Gmail API -> n8n Workflow -> AI Structured Extraction -> PostgreSQL + Google Sheets + Drive",
      stack: ["n8n", "Gmail API", "Google Sheets", "Google Drive", "PostgreSQL", "Docker", "HTTP APIs"],
      features: ["Automated email extraction", "Company intelligence generation", "Multi-destination structured sync"],
      results: ["Operational architecture implemented and tested"],
      featured: true,
      published: true,
      sortOrder: 2,
    },
    {
      slug: "histopathology-image-classification",
      title: "Colorectal Cancer Histopathology Image Classification",
      category: "AI",
      projectStatus: "Academic Research",
      evidenceLevel: EvidenceLevel.VERIFIED,
      summary:
        "Deep-learning computer vision research pipeline for classifying colorectal cancer histopathology images.",
      problem:
        "Manual histopathology image screening is time-intensive and benefits from automated decision-support research.",
      solution:
        "Built image preprocessing, augmentation, dataset organization, and PyTorch/TensorFlow deep learning training and evaluation pipelines.",
      architecture: "Histopathology Dataset -> OpenCV/Augmentation Pipeline -> PyTorch CNN Training -> Evaluation",
      stack: ["Python", "PyTorch", "TensorFlow", "OpenCV", "NumPy", "Pandas"],
      features: ["Image preprocessing & augmentation", "Model training & validation metrics"],
      results: ["Completed Landmark University academic research"],
      year: 2024,
      featured: true,
      published: true,
      sortOrder: 3,
    },
    {
      slug: "large-digital-media-catalogue-processing",
      title: "Large Digital Media Catalogue Processing (17,000+ Records)",
      category: "Data",
      projectStatus: "Completed",
      evidenceLevel: EvidenceLevel.VERIFIED,
      summary:
        "Automated Python/Pandas classification, metadata extraction, and deduplication across 17,000+ unstructured digital media records.",
      problem:
        "Large media archive suffered from inconsistent filenames, multiple date formats, missing metadata, and duplicates.",
      solution:
        "Implemented regex extraction, Pandas normalization, duplicate detection, manual review grouping, and structured CSV exports.",
      architecture: "Raw Media Archive -> Python Regex & Pandas Pipeline -> Deduplication & Review Groups -> Clean Export",
      stack: ["Python", "Pandas", "Regex", "CSV"],
      features: ["17,000+ records processed", "Multi-format date normalization", "Duplicate detection"],
      results: ["Verified large-scale structured media archive output"],
      featured: true,
      published: true,
      sortOrder: 4,
    },
    {
      slug: "cyberx-threatdetect",
      title: "CyberX AI Core / ThreatDetect",
      category: "Cybersecurity",
      projectStatus: "In Progress",
      evidenceLevel: EvidenceLevel.STRONGLY_SUPPORTED,
      summary:
        "Network traffic monitoring and suspicious activity detection application built with Python, Scapy, SQLite, and FastAPI.",
      problem:
        "Small teams need lightweight visibility into suspicious network packets and traffic anomalies.",
      solution:
        "Packet capture and inspection service with rule/anomaly detection exposed via FastAPI.",
      architecture: "Scapy Packet Capture -> Detection Engine -> SQLite -> FastAPI Endpoints",
      stack: ["Python", "Scapy", "SQLite", "FastAPI"],
      features: ["Traffic monitoring", "Suspicious activity detection", "Detection API"],
      results: ["Detection & monitoring capability established"],
      featured: false,
      published: true,
      sortOrder: 5,
    },
    {
      slug: "asset-intelligence-vulnerability-interface",
      title: "Asset Intelligence / Vulnerability Interface",
      category: "Cybersecurity",
      projectStatus: "In Progress",
      evidenceLevel: EvidenceLevel.STRONGLY_SUPPORTED,
      summary:
        "Security asset discovery and vulnerability management web interface built with Next.js, Prisma, and PostgreSQL.",
      problem:
        "Organizations need centralized visibility into digital assets and tracked vulnerabilities.",
      solution:
        "Full-stack dashboard backed by Next.js API routes, Prisma ORM, and PostgreSQL.",
      architecture: "Next.js UI -> API Routes -> Prisma ORM -> PostgreSQL",
      stack: ["Next.js", "TypeScript", "Prisma", "PostgreSQL"],
      features: ["Asset inventory", "Vulnerability tracking", "Security dashboard"],
      results: ["Strongly supported full-stack security UI"],
      featured: false,
      published: true,
      sortOrder: 6,
    },
    {
      slug: "destiny-digital-hub",
      title: "Destiny Digital Hub (DDHub)",
      category: "Education",
      projectStatus: "Concept",
      evidenceLevel: EvidenceLevel.DEVELOPING,
      summary:
        "Education-first learner intervention platform product architecture and PRD.",
      problem:
        "Learners need structured intervention pathways connecting instruction, practice, and progress.",
      solution:
        "Comprehensive PRD, role workflows, and platform architecture designed for future implementation.",
      architecture: "Modular LMS + Learner Progress & Intervention Workflows (PRD)",
      stack: ["Product Architecture", "PRD", "EdTech"],
      features: ["Learner pathways", "Role-based workflows"],
      results: ["Detailed product requirements established"],
      featured: false,
      published: true,
      sortOrder: 7,
    },
  ];

  for (const project of projects) {
    await prisma.projectShowcase.upsert({
      where: { slug: project.slug },
      update: project,
      create: project,
    });
  }

  console.log("✅ Seeded company profile, services, and portfolio projects.");
}
