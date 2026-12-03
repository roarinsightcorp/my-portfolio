import { PricingModel, PrismaClient } from "../../generated/prisma/client";

type FeatureSeed = {
  slug: string;
  name: string;
  priceNgn: number;
  priceUsd: number;
  pricingModel: PricingModel;
  isStartingPrice?: boolean;
  billingUnit?: string;
  includes: string;
};

type CategorySeed = {
  slug: string;
  name: string;
  description: string;
  features: FeatureSeed[];
};

const categories: CategorySeed[] = [
  {
    slug: "foundation-architecture",
    name: "Foundation & Architecture",
    description: "Core discovery, architecture, UI/UX, and foundational web deliverables.",
    features: [
      { slug: "requirements-discovery", name: "Requirements Discovery", priceNgn: 150000, priceUsd: 105, pricingModel: PricingModel.ONE_TIME, billingUnit: "One-time", includes: "Business requirements, workflows and scope definition" },
      { slug: "solution-architecture", name: "Solution Architecture", priceNgn: 300000, priceUsd: 210, pricingModel: PricingModel.ONE_TIME, billingUnit: "One-time", includes: "Technical architecture, modules and integration plan" },
      { slug: "custom-ui-ux-design", name: "Custom UI/UX Design", priceNgn: 200000, priceUsd: 140, pricingModel: PricingModel.ONE_TIME, billingUnit: "Per project", includes: "Custom interface and user-flow design" },
      { slug: "design-system", name: "Design System", priceNgn: 250000, priceUsd: 175, pricingModel: PricingModel.ONE_TIME, billingUnit: "Per project", includes: "Reusable visual components and design rules" },
      { slug: "responsive-web-application", name: "Responsive Web Application", priceNgn: 350000, priceUsd: 245, pricingModel: PricingModel.ONE_TIME, isStartingPrice: true, billingUnit: "Per project", includes: "Responsive implementation from approved design" },
      { slug: "custom-landing-page", name: "Custom Landing Page", priceNgn: 100000, priceUsd: 70, pricingModel: PricingModel.ONE_TIME, isStartingPrice: true, billingUnit: "Per page", includes: "Conversion-focused custom page" },
    ],
  },
  {
    slug: "identity-user-management",
    name: "Identity & User Management",
    description: "Authentication, RBAC, MFA, OAuth, and session lifecycle capabilities.",
    features: [
      { slug: "user-registration", name: "User Registration", priceNgn: 100000, priceUsd: 70, pricingModel: PricingModel.ONE_TIME, billingUnit: "One-time", includes: "Email/account registration" },
      { slug: "login-authentication", name: "Login & Authentication", priceNgn: 120000, priceUsd: 84, pricingModel: PricingModel.ONE_TIME, billingUnit: "One-time", includes: "Secure login and authentication" },
      { slug: "password-recovery", name: "Password Recovery", priceNgn: 75000, priceUsd: 52, pricingModel: PricingModel.ONE_TIME, billingUnit: "One-time", includes: "Reset and recovery workflow" },
      { slug: "email-verification", name: "Email Verification", priceNgn: 75000, priceUsd: 52, pricingModel: PricingModel.ONE_TIME, billingUnit: "One-time", includes: "Account verification" },
      { slug: "user-profiles", name: "User Profiles", priceNgn: 100000, priceUsd: 70, pricingModel: PricingModel.ONE_TIME, billingUnit: "One-time", includes: "Editable customer/user profiles" },
      { slug: "roles-permissions", name: "Roles & Permissions", priceNgn: 200000, priceUsd: 140, pricingModel: PricingModel.ONE_TIME, billingUnit: "One-time", includes: "RBAC and access control" },
      { slug: "oauth-social-login", name: "OAuth / Social Login", priceNgn: 150000, priceUsd: 105, pricingModel: PricingModel.PER_INTEGRATION, billingUnit: "Per provider", includes: "Google, Microsoft, etc." },
      { slug: "multi-factor-authentication", name: "Multi-factor Authentication", priceNgn: 200000, priceUsd: 140, pricingModel: PricingModel.ONE_TIME, billingUnit: "One-time", includes: "MFA / 2FA" },
      { slug: "session-management", name: "Session Management", priceNgn: 150000, priceUsd: 105, pricingModel: PricingModel.ONE_TIME, billingUnit: "One-time", includes: "Session and device management" },
    ],
  },
  {
    slug: "content-website-features",
    name: "Content & Website Features",
    description: "CMS, articles, dynamic pages, media library, search, and SEO.",
    features: [
      { slug: "cms-admin-content-editor", name: "CMS / Admin Content Editor", priceNgn: 250000, priceUsd: 175, pricingModel: PricingModel.ONE_TIME, billingUnit: "One-time", includes: "Manage site content without code" },
      { slug: "blog-articles", name: "Blog / Articles", priceNgn: 200000, priceUsd: 140, pricingModel: PricingModel.ONE_TIME, billingUnit: "One-time", includes: "Posts, categories, tags and publishing" },
      { slug: "pages-management", name: "Pages Management", priceNgn: 150000, priceUsd: 105, pricingModel: PricingModel.ONE_TIME, billingUnit: "One-time", includes: "Dynamic page creation" },
      { slug: "media-library", name: "Media Library", priceNgn: 200000, priceUsd: 140, pricingModel: PricingModel.ONE_TIME, billingUnit: "One-time", includes: "Images, documents and media management" },
      { slug: "site-search", name: "Search", priceNgn: 200000, priceUsd: 140, pricingModel: PricingModel.ONE_TIME, billingUnit: "One-time", includes: "Site/content search" },
      { slug: "comments-reviews", name: "Comments / Reviews", priceNgn: 150000, priceUsd: 105, pricingModel: PricingModel.ONE_TIME, billingUnit: "One-time", includes: "User-generated comments or reviews" },
      { slug: "newsletter", name: "Newsletter", priceNgn: 150000, priceUsd: 105, pricingModel: PricingModel.ONE_TIME, billingUnit: "One-time", includes: "Subscriber collection and campaigns integration" },
      { slug: "multilingual-support", name: "Multilingual Support", priceNgn: 250000, priceUsd: 175, pricingModel: PricingModel.ONE_TIME, billingUnit: "One-time", includes: "Multiple language content" },
      { slug: "seo-management", name: "SEO Management", priceNgn: 150000, priceUsd: 105, pricingModel: PricingModel.ONE_TIME, billingUnit: "One-time", includes: "Metadata, sitemap and SEO controls" },
    ],
  },
  {
    slug: "business-customer-operations",
    name: "Business & Customer Operations",
    description: "Portals, dashboards, notifications, bookings, scheduling, and approvals.",
    features: [
      { slug: "contact-enquiry-forms", name: "Contact / Enquiry Forms", priceNgn: 75000, priceUsd: 52, pricingModel: PricingModel.ONE_TIME, billingUnit: "One-time", includes: "Custom lead/contact forms" },
      { slug: "customer-portal", name: "Customer Portal", priceNgn: 400000, priceUsd: 280, pricingModel: PricingModel.ONE_TIME, billingUnit: "One-time", includes: "Authenticated customer dashboard" },
      { slug: "admin-dashboard", name: "Admin Dashboard", priceNgn: 300000, priceUsd: 210, pricingModel: PricingModel.ONE_TIME, billingUnit: "One-time", includes: "Custom operational dashboard" },
      { slug: "in-app-notifications", name: "Notifications", priceNgn: 150000, priceUsd: 105, pricingModel: PricingModel.ONE_TIME, billingUnit: "One-time", includes: "In-app notification framework" },
      { slug: "email-notifications", name: "Email Notifications", priceNgn: 100000, priceUsd: 70, pricingModel: PricingModel.ONE_TIME, billingUnit: "One-time", includes: "Transactional email workflows" },
      { slug: "sms-notifications", name: "SMS Notifications", priceNgn: 100000, priceUsd: 70, pricingModel: PricingModel.SETUP_PLUS_USAGE, billingUnit: "Setup + usage", includes: "SMS provider integration" },
      { slug: "whatsapp-integration", name: "WhatsApp Integration", priceNgn: 250000, priceUsd: 175, pricingModel: PricingModel.SETUP_PLUS_USAGE, billingUnit: "Setup + provider fees", includes: "WhatsApp messaging workflows" },
      { slug: "booking-appointment-system", name: "Booking / Appointment System", priceNgn: 350000, priceUsd: 245, pricingModel: PricingModel.ONE_TIME, billingUnit: "One-time", includes: "Availability, booking and reminders" },
      { slug: "calendar-scheduling", name: "Calendar / Scheduling", priceNgn: 300000, priceUsd: 210, pricingModel: PricingModel.ONE_TIME, billingUnit: "One-time", includes: "Events, availability and scheduling" },
      { slug: "workflow-approval-engine", name: "Workflow / Approval Engine", priceNgn: 400000, priceUsd: 280, pricingModel: PricingModel.ONE_TIME, billingUnit: "One-time", includes: "Rules, approvals and automated actions" },
    ],
  },
  {
    slug: "commerce-payments",
    name: "Commerce & Payments",
    description: "Catalogs, carts, checkouts, invoices, gateways, subscriptions, and marketplaces.",
    features: [
      { slug: "product-catalogue", name: "Product Catalogue", priceNgn: 250000, priceUsd: 175, pricingModel: PricingModel.ONE_TIME, billingUnit: "One-time", includes: "Products, categories and attributes" },
      { slug: "shopping-cart", name: "Shopping Cart", priceNgn: 200000, priceUsd: 140, pricingModel: PricingModel.ONE_TIME, billingUnit: "One-time", includes: "Cart and quantity management" },
      { slug: "checkout", name: "Checkout", priceNgn: 200000, priceUsd: 140, pricingModel: PricingModel.ONE_TIME, billingUnit: "One-time", includes: "Customer checkout workflow" },
      { slug: "order-management", name: "Order Management", priceNgn: 250000, priceUsd: 175, pricingModel: PricingModel.ONE_TIME, billingUnit: "One-time", includes: "Order lifecycle and administration" },
      { slug: "payment-gateway-integration", name: "Payment Gateway Integration", priceNgn: 200000, priceUsd: 140, pricingModel: PricingModel.PER_INTEGRATION, billingUnit: "Per gateway", includes: "Paystack, Flutterwave, OPay, Stripe, etc." },
      { slug: "invoice-receipt-generation", name: "Invoice / Receipt Generation", priceNgn: 150000, priceUsd: 105, pricingModel: PricingModel.ONE_TIME, billingUnit: "One-time", includes: "Digital invoices and receipts" },
      { slug: "coupons-discounts", name: "Coupons / Discounts", priceNgn: 150000, priceUsd: 105, pricingModel: PricingModel.ONE_TIME, billingUnit: "One-time", includes: "Promotions and discount rules" },
      { slug: "subscription-billing", name: "Subscription Billing", priceNgn: 400000, priceUsd: 280, pricingModel: PricingModel.ONE_TIME, billingUnit: "One-time", includes: "Recurring subscriptions and renewals" },
      { slug: "multi-vendor-marketplace", name: "Multi-vendor Marketplace", priceNgn: 1000000, priceUsd: 700, pricingModel: PricingModel.ONE_TIME, billingUnit: "One-time", includes: "Vendors, commissions and marketplace operations" },
    ],
  },
  {
    slug: "inventory-resource-management",
    name: "Inventory & Resource Management",
    description: "Stock control, warehouses, resource availability, and low-stock alerts.",
    features: [
      { slug: "inventory-management", name: "Inventory Management", priceNgn: 350000, priceUsd: 245, pricingModel: PricingModel.ONE_TIME, billingUnit: "One-time", includes: "Stock, quantities and product inventory" },
      { slug: "stock-movement", name: "Stock Movement", priceNgn: 200000, priceUsd: 140, pricingModel: PricingModel.ONE_TIME, billingUnit: "One-time", includes: "Stock-in, stock-out and transfers" },
      { slug: "warehouse-management", name: "Warehouse Management", priceNgn: 350000, priceUsd: 245, pricingModel: PricingModel.ONE_TIME, billingUnit: "One-time", includes: "Multiple warehouses/locations" },
      { slug: "resource-availability", name: "Resource Availability", priceNgn: 250000, priceUsd: 175, pricingModel: PricingModel.ONE_TIME, billingUnit: "One-time", includes: "Track availability of rooms, equipment or resources" },
      { slug: "low-stock-alerts", name: "Low-stock Alerts", priceNgn: 100000, priceUsd: 70, pricingModel: PricingModel.ONE_TIME, billingUnit: "One-time", includes: "Threshold-based notifications" },
    ],
  },
  {
    slug: "learning-education",
    name: "Learning & Education",
    description: "LMS courses, students, instructors, assessments, progress, and certificates.",
    features: [
      { slug: "course-management", name: "Course Management", priceNgn: 350000, priceUsd: 245, pricingModel: PricingModel.ONE_TIME, billingUnit: "One-time", includes: "Courses, modules and lessons" },
      { slug: "student-management", name: "Student Management", priceNgn: 250000, priceUsd: 175, pricingModel: PricingModel.ONE_TIME, billingUnit: "One-time", includes: "Student accounts and records" },
      { slug: "instructor-management", name: "Instructor Management", priceNgn: 200000, priceUsd: 140, pricingModel: PricingModel.ONE_TIME, billingUnit: "One-time", includes: "Instructor profiles and access" },
      { slug: "quizzes-assessments", name: "Quizzes & Assessments", priceNgn: 250000, priceUsd: 175, pricingModel: PricingModel.ONE_TIME, billingUnit: "One-time", includes: "Tests, scoring and attempts" },
      { slug: "assignments", name: "Assignments", priceNgn: 200000, priceUsd: 140, pricingModel: PricingModel.ONE_TIME, billingUnit: "One-time", includes: "Submission and grading workflows" },
      { slug: "progress-tracking", name: "Progress Tracking", priceNgn: 200000, priceUsd: 140, pricingModel: PricingModel.ONE_TIME, billingUnit: "One-time", includes: "Learning progress and completion" },
      { slug: "certificates", name: "Certificates", priceNgn: 200000, priceUsd: 140, pricingModel: PricingModel.ONE_TIME, billingUnit: "One-time", includes: "Certificate generation and verification" },
      { slug: "learning-payments", name: "Learning Payments", priceNgn: 200000, priceUsd: 140, pricingModel: PricingModel.ONE_TIME, billingUnit: "One-time", includes: "Paid courses and enrolment" },
    ],
  },
  {
    slug: "ai-intelligent-features",
    name: "AI & Intelligent Features",
    description: "Conversational AI, RAG, agents, classification, prediction, vision, and monitoring.",
    features: [
      { slug: "ai-chatbot", name: "AI Chatbot", priceNgn: 350000, priceUsd: 245, pricingModel: PricingModel.SETUP_PLUS_USAGE, isStartingPrice: true, billingUnit: "Setup + usage", includes: "AI conversational assistant" },
      { slug: "rag-private-knowledge-base", name: "RAG / Private Knowledge Base", priceNgn: 650000, priceUsd: 455, pricingModel: PricingModel.SETUP_PLUS_USAGE, billingUnit: "Setup + usage", includes: "AI grounded on private documents/data" },
      { slug: "ai-agent-workflow", name: "AI Agent Workflow", priceNgn: 750000, priceUsd: 525, pricingModel: PricingModel.SETUP_PLUS_USAGE, isStartingPrice: true, billingUnit: "Setup + usage", includes: "Multi-step AI actions and automation" },
      { slug: "ai-classification", name: "AI Classification", priceNgn: 500000, priceUsd: 350, pricingModel: PricingModel.SETUP_PLUS_USAGE, isStartingPrice: true, billingUnit: "One-time + usage", includes: "Text/image classification" },
      { slug: "ai-prediction", name: "AI Prediction", priceNgn: 750000, priceUsd: 525, pricingModel: PricingModel.SETUP_PLUS_USAGE, isStartingPrice: true, billingUnit: "One-time + usage", includes: "Predictive ML capability" },
      { slug: "computer-vision", name: "Computer Vision", priceNgn: 1000000, priceUsd: 700, pricingModel: PricingModel.SETUP_PLUS_USAGE, isStartingPrice: true, billingUnit: "One-time + usage", includes: "Image/video intelligence" },
      { slug: "anomaly-fraud-detection", name: "Anomaly / Fraud Detection", priceNgn: 1000000, priceUsd: 700, pricingModel: PricingModel.SETUP_PLUS_USAGE, isStartingPrice: true, billingUnit: "One-time + usage", includes: "AI-assisted anomaly/risk detection" },
      { slug: "ai-recommendations", name: "AI Recommendations", priceNgn: 700000, priceUsd: 490, pricingModel: PricingModel.SETUP_PLUS_USAGE, billingUnit: "Setup + usage", includes: "Personalized recommendations" },
      { slug: "ai-summarization", name: "AI Summarization", priceNgn: 350000, priceUsd: 245, pricingModel: PricingModel.SETUP_PLUS_USAGE, billingUnit: "Setup + usage", includes: "Automated summaries" },
      { slug: "ai-monitoring", name: "AI Monitoring", priceNgn: 600000, priceUsd: 420, pricingModel: PricingModel.SETUP_PLUS_USAGE, isStartingPrice: true, billingUnit: "Setup + usage", includes: "AI-assisted website/email/system monitoring" },
    ],
  },
  {
    slug: "monitoring-security-infrastructure",
    name: "Monitoring, Security & Infrastructure",
    description: "Audit logs, security dashboards, threat detection, SIEM, backups, and HA.",
    features: [
      { slug: "audit-logging", name: "Audit Logging", priceNgn: 200000, priceUsd: 140, pricingModel: PricingModel.ONE_TIME, billingUnit: "One-time", includes: "Track security-sensitive actions" },
      { slug: "security-dashboard", name: "Security Dashboard", priceNgn: 300000, priceUsd: 210, pricingModel: PricingModel.ONE_TIME, billingUnit: "One-time", includes: "Security monitoring interface" },
      { slug: "activity-monitoring", name: "Activity Monitoring", priceNgn: 200000, priceUsd: 140, pricingModel: PricingModel.ONE_TIME, billingUnit: "One-time", includes: "Operational activity tracking" },
      { slug: "website-monitoring", name: "Website Monitoring", priceNgn: 250000, priceUsd: 175, pricingModel: PricingModel.SETUP_PLUS_USAGE, billingUnit: "Setup + usage", includes: "Availability and change monitoring" },
      { slug: "api-monitoring", name: "API Monitoring", priceNgn: 250000, priceUsd: 175, pricingModel: PricingModel.SETUP_PLUS_USAGE, billingUnit: "Setup + usage", includes: "API health and response monitoring" },
      { slug: "network-monitoring", name: "Network Monitoring", priceNgn: 750000, priceUsd: 525, pricingModel: PricingModel.ONE_TIME, isStartingPrice: true, billingUnit: "Setup", includes: "Network events and visibility" },
      { slug: "malware-threat-detection", name: "Malware / Threat Detection", priceNgn: 1000000, priceUsd: 700, pricingModel: PricingModel.SETUP_PLUS_USAGE, isStartingPrice: true, billingUnit: "Setup + usage", includes: "Detection and alerting" },
      { slug: "siem-security-integration", name: "SIEM / Security Integration", priceNgn: 800000, priceUsd: 560, pricingModel: PricingModel.PER_INTEGRATION, isStartingPrice: true, billingUnit: "Integration", includes: "Security platform integration" },
      { slug: "backup-configuration", name: "Backup Configuration", priceNgn: 150000, priceUsd: 105, pricingModel: PricingModel.ONE_TIME, billingUnit: "Setup", includes: "Backup strategy and configuration" },
      { slug: "high-availability", name: "High Availability", priceNgn: 750000, priceUsd: 525, pricingModel: PricingModel.CUSTOM, isStartingPrice: true, billingUnit: "Infrastructure", includes: "Redundancy and failover architecture" },
    ],
  },
  {
    slug: "files-data-integrations",
    name: "Files, Data & Integrations",
    description: "File storage, document management, migrations, REST/webhooks, CRM/ERP sync, and search.",
    features: [
      { slug: "file-upload-storage", name: "File Upload & Storage", priceNgn: 200000, priceUsd: 140, pricingModel: PricingModel.ONE_TIME, billingUnit: "One-time", includes: "Secure file handling" },
      { slug: "document-management", name: "Document Management", priceNgn: 300000, priceUsd: 210, pricingModel: PricingModel.ONE_TIME, billingUnit: "One-time", includes: "Documents, metadata and access" },
      { slug: "data-import-migration", name: "Data Import / Migration", priceNgn: 200000, priceUsd: 140, pricingModel: PricingModel.CUSTOM, isStartingPrice: true, billingUnit: "Scope dependent", includes: "Import legacy/customer data" },
      { slug: "rest-api", name: "REST API", priceNgn: 300000, priceUsd: 210, pricingModel: PricingModel.ONE_TIME, isStartingPrice: true, billingUnit: "One-time", includes: "Custom API layer" },
      { slug: "webhook-integration", name: "Webhook Integration", priceNgn: 150000, priceUsd: 105, pricingModel: PricingModel.PER_INTEGRATION, billingUnit: "Per integration", includes: "Event-driven external integration" },
      { slug: "third-party-api-integration", name: "Third-party API Integration", priceNgn: 200000, priceUsd: 140, pricingModel: PricingModel.PER_INTEGRATION, isStartingPrice: true, billingUnit: "Per integration", includes: "External service integration" },
      { slug: "crm-integration", name: "CRM Integration", priceNgn: 350000, priceUsd: 245, pricingModel: PricingModel.PER_INTEGRATION, isStartingPrice: true, billingUnit: "Integration", includes: "CRM synchronization" },
      { slug: "erp-integration", name: "ERP Integration", priceNgn: 500000, priceUsd: 350, pricingModel: PricingModel.PER_INTEGRATION, isStartingPrice: true, billingUnit: "Integration", includes: "ERP/business system integration" },
      { slug: "search-semantic-search", name: "Search / Semantic Search", priceNgn: 350000, priceUsd: 245, pricingModel: PricingModel.SETUP_PLUS_USAGE, isStartingPrice: true, billingUnit: "One-time + usage", includes: "Keyword or AI-powered search" },
    ],
  },
  {
    slug: "analytics-reporting",
    name: "Analytics & Reporting",
    description: "KPI dashboards, operational reports, CSV/Excel/PDF exports, and AI insights.",
    features: [
      { slug: "dashboard-kpis", name: "Dashboard & KPIs", priceNgn: 250000, priceUsd: 175, pricingModel: PricingModel.ONE_TIME, billingUnit: "One-time", includes: "Custom metrics dashboard" },
      { slug: "reports", name: "Reports", priceNgn: 200000, priceUsd: 140, pricingModel: PricingModel.ONE_TIME, billingUnit: "One-time", includes: "Operational/business reports" },
      { slug: "export-csv-excel", name: "Export to CSV / Excel", priceNgn: 100000, priceUsd: 70, pricingModel: PricingModel.ONE_TIME, billingUnit: "One-time", includes: "Data export" },
      { slug: "pdf-report-generation", name: "PDF Report Generation", priceNgn: 150000, priceUsd: 105, pricingModel: PricingModel.ONE_TIME, billingUnit: "One-time", includes: "Generated reports/documents" },
      { slug: "advanced-analytics", name: "Advanced Analytics", priceNgn: 400000, priceUsd: 280, pricingModel: PricingModel.ONE_TIME, billingUnit: "One-time", includes: "Deeper analytics and trends" },
      { slug: "ai-analytics-insights", name: "AI Analytics / Insights", priceNgn: 600000, priceUsd: 420, pricingModel: PricingModel.SETUP_PLUS_USAGE, isStartingPrice: true, billingUnit: "Setup + usage", includes: "AI-generated insights" },
    ],
  },
  {
    slug: "deployment-support-lifecycle",
    name: "Deployment, Support & Lifecycle",
    description: "Deployment, CI/CD, cloud setup, DNS/SSL, docs, training, and monthly retainers.",
    features: [
      { slug: "production-deployment", name: "Production Deployment", priceNgn: 150000, priceUsd: 105, pricingModel: PricingModel.ONE_TIME, isStartingPrice: true, billingUnit: "Per environment", includes: "Deploy application to production" },
      { slug: "ci-cd-pipeline", name: "CI/CD Pipeline", priceNgn: 250000, priceUsd: 175, pricingModel: PricingModel.ONE_TIME, billingUnit: "One-time", includes: "Automated build/test/deployment" },
      { slug: "cloud-infrastructure-setup", name: "Cloud Infrastructure Setup", priceNgn: 200000, priceUsd: 140, pricingModel: PricingModel.ONE_TIME, isStartingPrice: true, billingUnit: "Setup", includes: "Cloud environment configuration" },
      { slug: "domain-dns-configuration", name: "Domain & DNS Configuration", priceNgn: 75000, priceUsd: 52, pricingModel: PricingModel.ONE_TIME, billingUnit: "Setup", includes: "Domain/DNS configuration" },
      { slug: "ssl-security-configuration", name: "SSL / Security Configuration", priceNgn: 75000, priceUsd: 52, pricingModel: PricingModel.ONE_TIME, billingUnit: "Setup", includes: "HTTPS and baseline security" },
      { slug: "technical-documentation", name: "Technical Documentation", priceNgn: 150000, priceUsd: 105, pricingModel: PricingModel.ONE_TIME, billingUnit: "One-time", includes: "Technical and operational documentation" },
      { slug: "training-handover", name: "Training & Handover", priceNgn: 150000, priceUsd: 105, pricingModel: PricingModel.ONE_TIME, billingUnit: "Session/package", includes: "Admin/user training" },
      { slug: "maintenance-support", name: "Maintenance & Support", priceNgn: 100000, priceUsd: 70, pricingModel: PricingModel.MONTHLY, isStartingPrice: true, billingUnit: "Monthly", includes: "Bug fixes and operational support" },
      { slug: "feature-enhancement-retainer", name: "Feature Enhancement Retainer", priceNgn: 250000, priceUsd: 175, pricingModel: PricingModel.MONTHLY, isStartingPrice: true, billingUnit: "Monthly", includes: "Ongoing development capacity" },
    ],
  },
];

const professionalServices = [
  { slug: "pro-discovery-requirements", name: "Discovery & Requirements", priceNgn: 150000, priceUsd: 105, isStartingPrice: true, billingScope: "Per engagement", pricingModel: PricingModel.ONE_TIME, sortOrder: 1 },
  { slug: "pro-ui-ux-design", name: "UI/UX Design", priceNgn: 200000, priceUsd: 140, isStartingPrice: true, billingScope: "Per project", pricingModel: PricingModel.ONE_TIME, sortOrder: 2 },
  { slug: "pro-api-development-integration", name: "API Development & Integration", priceNgn: 250000, priceUsd: 175, isStartingPrice: true, billingScope: "Per integration", pricingModel: PricingModel.PER_INTEGRATION, sortOrder: 3 },
  { slug: "pro-cloud-deployment", name: "Cloud Deployment", priceNgn: 150000, priceUsd: 105, isStartingPrice: true, billingScope: "Per environment", pricingModel: PricingModel.ONE_TIME, sortOrder: 4 },
  { slug: "pro-devops-ci-cd-setup", name: "DevOps / CI-CD Setup", priceNgn: 250000, priceUsd: 175, isStartingPrice: true, billingScope: "Per project", pricingModel: PricingModel.ONE_TIME, sortOrder: 5 },
  { slug: "pro-data-migration", name: "Data Migration", priceNgn: 200000, priceUsd: 140, isStartingPrice: true, billingScope: "Scope dependent", pricingModel: PricingModel.CUSTOM, sortOrder: 6 },
  { slug: "pro-custom-ai-model-development", name: "Custom AI Model Development", priceNgn: 1000000, priceUsd: 700, isStartingPrice: true, billingScope: "Scope dependent", pricingModel: PricingModel.CUSTOM, sortOrder: 7 },
  { slug: "pro-maintenance-support", name: "Maintenance & Support", priceNgn: 100000, priceUsd: 70, isStartingPrice: true, billingScope: "Monthly", pricingModel: PricingModel.MONTHLY, sortOrder: 8 },
  { slug: "pro-security-assessment", name: "Security Assessment", priceNgn: 300000, priceUsd: 210, isStartingPrice: true, billingScope: "Per assessment", pricingModel: PricingModel.ONE_TIME, sortOrder: 9 },
  { slug: "pro-custom-enterprise-architecture", name: "Custom Enterprise Architecture", priceNgn: 500000, priceUsd: 350, isStartingPrice: true, billingScope: "Per engagement", pricingModel: PricingModel.ONE_TIME, sortOrder: 10 },
];

export async function seedCatalogFeatures(prisma: PrismaClient) {
  console.log("🌱 Seeding feature pricing catalogue & professional services...");

  for (let cIdx = 0; cIdx < categories.length; cIdx++) {
    const cat = categories[cIdx];
    const savedCategory = await prisma.featureCategory.upsert({
      where: { slug: cat.slug },
      update: { name: cat.name, description: cat.description, sortOrder: cIdx + 1 },
      create: { slug: cat.slug, name: cat.name, description: cat.description, sortOrder: cIdx + 1 },
    });

    for (let fIdx = 0; fIdx < cat.features.length; fIdx++) {
      const f = cat.features[fIdx];
      await prisma.catalogFeature.upsert({
        where: { slug: f.slug },
        update: {
          name: f.name,
          categoryId: savedCategory.id,
          priceNgn: f.priceNgn,
          priceUsd: f.priceUsd,
          pricingModel: f.pricingModel,
          isStartingPrice: f.isStartingPrice ?? false,
          billingUnit: f.billingUnit ?? null,
          includes: f.includes,
          sortOrder: fIdx + 1,
        },
        create: {
          slug: f.slug,
          name: f.name,
          categoryId: savedCategory.id,
          priceNgn: f.priceNgn,
          priceUsd: f.priceUsd,
          pricingModel: f.pricingModel,
          isStartingPrice: f.isStartingPrice ?? false,
          billingUnit: f.billingUnit ?? null,
          includes: f.includes,
          sortOrder: fIdx + 1,
        },
      });
    }
  }

  for (const service of professionalServices) {
    await prisma.professionalServiceItem.upsert({
      where: { slug: service.slug },
      update: service,
      create: service,
    });
  }

  console.log(`✅ Seeded ${categories.length} feature categories and ${professionalServices.length} professional services.`);
}
