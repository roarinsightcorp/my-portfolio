"use client";

import Image from "next/image";
import Link from "next/link";
import {
  FormEvent,
  useCallback,
  useEffect,
  useMemo,
  useState,
} from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import {
  apiRequest,
  CatalogFeature,
  CompanyProfile,
  Currency,
  Estimate,
  FeatureCategory,
  formatPrice,
  formatPricingModel,
  ProfessionalService,
  Project,
  Service,
  Solution,
} from "@/lib/api";
import { AuditInquiryModal } from "@/components/audit-inquiry";
import { trackAnalyticsAction } from "@/lib/analytics";
import { CatalogViewTracker } from "@/components/catalog-view-tracker";
import { StackedFeatureTabs } from "@/components/StackedFeatureTabs";

type SiteData = {
  company: CompanyProfile;
  services: Service[];
  solutions: Solution[];
  categories: FeatureCategory[];
  professionalServices: ProfessionalService[];
  projects: Project[];
};

type IconName =
  | "arrow"
  | "spark"
  | "layers"
  | "code"
  | "automation"
  | "brain"
  | "shield"
  | "data"
  | "education"
  | "check"
  | "plus"
  | "close"
  | "mail"
  | "menu";

function Icon({
  name,
  size = 20,
}: {
  name: IconName;
  size?: number;
}) {
  const paths: Record<IconName, React.ReactNode> = {
    arrow: <path d="M5 12h14m-7-7 7 7-7 7" />,
    spark: (
      <>
        <path d="m12 3 1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8L12 3Z" />
        <path d="m19 16 .8 2.2L22 19l-2.2.8L19 22l-.8-2.2L16 19l2.2-.8L19 16Z" />
      </>
    ),
    layers: (
      <>
        <path d="m12 3 9 5-9 5-9-5 9-5Z" />
        <path d="m3 12 9 5 9-5M3 16l9 5 9-5" />
      </>
    ),
    code: (
      <>
        <path d="m8 7-5 5 5 5m8-10 5 5-5 5m-2-12-4 14" />
      </>
    ),
    automation: (
      <>
        <rect x="3" y="4" width="7" height="6" rx="1" />
        <rect x="14" y="14" width="7" height="6" rx="1" />
        <path d="M10 7h3a2 2 0 0 1 2 2v5M14 17h-3a2 2 0 0 1-2-2v-5" />
        <path d="m13 12 2 2 2-2" />
      </>
    ),
    brain: (
      <>
        <path d="M12 5a3 3 0 0 0-5.8-1A3.5 3.5 0 0 0 4 10a3.5 3.5 0 0 0 2 6.4A3 3 0 0 0 12 18V5Z" />
        <path d="M12 5a3 3 0 0 1 5.8-1A3.5 3.5 0 0 1 20 10a3.5 3.5 0 0 1-2 6.4A3 3 0 0 1 12 18M8 8h.01M7 13h.01M16 8h.01M17 13h.01M12 10v.01" />
      </>
    ),
    shield: (
      <>
        <path d="M12 22s8-4 8-11V5l-8-3-8 3v6c0 7 8 11 8 11Z" />
        <path d="m9 12 2 2 4-4" />
      </>
    ),
    data: (
      <>
        <path d="M4 19V5m0 14h17" />
        <path d="m7 15 4-4 3 2 5-6" />
        <circle cx="7" cy="15" r="1" />
        <circle cx="11" cy="11" r="1" />
        <circle cx="14" cy="13" r="1" />
        <circle cx="19" cy="7" r="1" />
      </>
    ),
    education: (
      <>
        <path d="m2 10 10-5 10 5-10 5-10-5Z" />
        <path d="M6 12v5c3.5 3 8.5 3 12 0v-5m4-2v6" />
      </>
    ),
    check: <path d="m5 12 4 4L19 6" />,
    plus: <path d="M12 5v14m-7-7h14" />,
    close: <path d="m18 6-12 12M6 6l12 12" />,
    mail: (
      <>
        <rect x="3" y="5" width="18" height="14" rx="2" />
        <path d="m3 7 9 6 9-6" />
      </>
    ),
    menu: <path d="M4 7h16M4 12h16M4 17h16" />,
  };

  return (
    <svg
      aria-hidden="true"
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      {paths[name]}
    </svg>
  );
}

type PortfolioCard = {
  slug: string;
  title: string;
  badge: string;
  summary: string;
  stack: string[];
  fromCms?: boolean;
  artwork:
    | "hiring"
    | "archive"
    | "phishing"
    | "histopathology"
    | "threat"
    | "support"
    | "edtech";
};

function inferArtwork(slug: string, category: string): PortfolioCard["artwork"] {
  const key = `${slug} ${category}`.toLowerCase();
  if (/hiring|lead|crm|recruit/.test(key)) return "hiring";
  if (/archive|media|data|etl/.test(key)) return "archive";
  if (/phishing|url/.test(key)) return "phishing";
  if (/histo|cancer|vision|medical|bio/.test(key)) return "histopathology";
  if (/threat|security|network|fraud/.test(key)) return "threat";
  if (/support|chat|whatsapp|rag/.test(key)) return "support";
  return "edtech";
}

const verifiedWork: PortfolioCard[] = [
  {
    slug: "linkedin-hiring-leads-engine",
    title: "LinkedIn Hiring Leads & Company Research Engine",
    badge: "VERIFIED · OPERATIONAL SYSTEM",
    summary:
      "Automated recruitment intelligence workflow that extracts hiring signals from Gmail, enriches company data via AI structured outputs, and logs actionable leads into Google Sheets, Google Drive, and PostgreSQL.",
    stack: ["n8n", "PostgreSQL", "Gmail & Google Sheets API", "Docker"],
    artwork: "hiring",
  },
  {
    slug: "digital-media-catalogue-processor",
    title: "Large-Scale Digital Media Catalogue Processor (17,000+ Records)",
    badge: "VERIFIED · DATA ENGINEERING",
    summary:
      "Automated classification and deduplication pipeline that cleaned over 17,000 unstructured media assets—standardizing inconsistent filenames, extracting missing date metadata via regex, and exporting structured archive indexes.",
    stack: ["Python", "Pandas", "Regex", "Structured CSV"],
    artwork: "archive",
  },
  {
    slug: "ai-phishing-url-detection",
    title: "AI Phishing URL Detection Platform",
    badge: "VERIFIED · CYBERSECURITY & ML",
    summary:
      "Machine-learning classification pipeline built to score and flag malicious phishing URLs using ensemble models (XGBoost, Random Forest, MLP) deployed over a serverless AWS inference architecture.",
    stack: ["Python", "Scikit-Learn", "XGBoost", "AWS SageMaker & Lambda"],
    artwork: "phishing",
  },
  {
    slug: "colorectal-histopathology-classification",
    title: "Colorectal Cancer Histopathology Image Classification",
    badge: "VERIFIED · ACADEMIC AI RESEARCH",
    summary:
      "Computer vision deep-learning pipeline developed at Landmark University for preprocessing, augmenting, and classifying histopathology tissue slides to support diagnostic research.",
    stack: ["Python", "PyTorch", "OpenCV", "NumPy"],
    artwork: "histopathology",
  },
];

const demoConcepts: PortfolioCard[] = [
  {
    slug: "threatdetect-asset-intelligence",
    title: "ThreatDetect & Asset Intelligence Security Dashboard",
    badge: "PROTOTYPE · CYBERSECURITY MONITORING",
    summary:
      "Network packet monitoring engine paired with a Next.js vulnerability and asset discovery interface for surfacing suspicious traffic anomalies and security posture insights.",
    stack: ["Next.js", "FastAPI", "Scapy", "Prisma", "PostgreSQL"],
    artwork: "threat",
  },
  {
    slug: "omnichannel-ai-customer-support",
    title: "Omnichannel AI Customer Support & WhatsApp Assistant",
    badge: "DEMO CONCEPT · SME AUTOMATION",
    summary:
      "Conversational support architecture grounded on a business's private knowledge base (RAG) to answer FAQs, capture leads, and escalate complex inquiries to human staff via web or WhatsApp.",
    stack: ["RAG / LLM", "n8n", "WhatsApp Business API", "Next.js"],
    artwork: "support",
  },
  {
    slug: "destiny-digital-hub-lms",
    title: "Destiny Digital Hub (DDHub) & LMS Architecture",
    badge: "PRODUCT ARCHITECTURE · EDTECH",
    summary:
      "Comprehensive product requirements and learner-pathway architecture designed for youth digital literacy, coding cohorts, and progress tracking across schools and STEM hubs.",
    stack: ["System Architecture", "PRD", "Curriculum Design"],
    artwork: "edtech",
  },
];

function PortfolioArtwork({ card }: { card: PortfolioCard }) {
  return (
    <div className={`project-art project-art-${card.artwork}`} aria-hidden="true">
      {card.artwork === "hiring" && (
        <div className="flow-graphic">
          <div className="flow-node"><span>01</span>GMAIL</div>
          <i />
          <div className="flow-node flow-node-active"><span>02</span>AI</div>
          <i />
          <div className="flow-node"><span>03</span>SHEETS</div>
          <div className="flow-orbit">HIRING SIGNALS · GOOGLE DRIVE</div>
        </div>
      )}
      {card.artwork === "archive" && (
        <div className="archive-graphic">
          <div className="archive-big">17<span>k+</span></div>
          <div className="archive-lines"><i /><i /><i /><i /></div>
          <div className="archive-label">MEDIA ASSETS <span>CLASSIFIED · INDEXED</span></div>
        </div>
      )}
      {(card.artwork === "phishing" || card.artwork === "threat") && (
        <div className="phishing-graphic">
          <div className="scan-ring ring-a" /><div className="scan-ring ring-b" />
          <span className="scan-core"><Icon name="shield" size={28} /></span>
          <span className="scan-point point-a" /><span className="scan-point point-b" />
          <span className="scan-point point-c" /><span className="scan-point point-d" />
          <div className="scan-caption">
            {card.artwork === "threat" ? "ASSET SIGNALS" : "URL SIGNALS"} <b>ANALYSED</b>
          </div>
        </div>
      )}
      {card.artwork === "histopathology" && (
        <div className="cells-graphic">
          <div className="cell-grid">{Array.from({ length: 25 }, (_, cell) => <i key={cell} />)}</div>
          <div className="cell-label">HISTOPATHOLOGY <span>RESEARCH</span></div>
        </div>
      )}
      {(card.artwork === "support" || card.artwork === "edtech") && (
        <div className="flow-graphic">
          {(card.artwork === "support" ? ["WEB", "RAG", "HUMAN"] : ["CURRICULUM", "COHORT", "PROGRESS"]).map((step, index) => (
            <span className={index === 1 ? "flow-node flow-node-active" : "flow-node"} key={step}>
              <span>0{index + 1}</span>{step}
            </span>
          )).flatMap((node, index, steps) => index < steps.length - 1 ? [node, <i key={`arrow-${index}`} />] : [node])}
          <div className="flow-orbit">
            {card.artwork === "support" ? "KNOWLEDGE · ESCALATION" : "LEARNER PATHWAYS"}
          </div>
        </div>
      )}
    </div>
  );
}

const logoSrc =
  process.env.NEXT_PUBLIC_BRAND_LOGO_URL || "/images/logo.png";

const socialProfiles = [
  {
    label: "LinkedIn",
    href:
      process.env.NEXT_PUBLIC_LINKEDIN_URL ||
      "https://www.linkedin.com/in/daniel-akinyemi-51551531b/",
  },
  {
    label: "Instagram",
    href:
      process.env.NEXT_PUBLIC_INSTAGRAM_URL ||
      "https://www.instagram.com/roarinsight",
  },
  {
    label: "Facebook",
    href:
      process.env.NEXT_PUBLIC_FACEBOOK_URL ||
      "https://www.facebook.com/profile.php?id=61575060407792",
  },
  {
    label: "TikTok",
    href: process.env.NEXT_PUBLIC_TIKTOK_URL || "https://www.tiktok.com/@roarnml",
  },
  {
    label: "YouTube",
    href:
      process.env.NEXT_PUBLIC_YOUTUBE_URL ||
      "https://www.youtube.com/channel/UCuGXLYQx9YOqlFG8rTEnBmg",
  },
];

function getSolutionGroup(solution: Solution): string {
  const text = `${solution.name} ${solution.tagline}`.toLowerCase();
  if (/security|fraud|malware|network/.test(text)) return "Security";
  if (/ai |ai-|artificial|monitoring|chatbot|diagnosis/.test(text)) return "AI";
  if (/education|learning|academy/.test(text)) return "Education";
  if (/website|portfolio|e-commerce|business platform/.test(text))
    return "Web & business";
  return "Business systems";
}

export function LandingPage({ configuratorOnly = false }: { configuratorOnly?: boolean }) {
  const [siteData, setSiteData] = useState<SiteData | null>(null);
  const [loadError, setLoadError] = useState("");
  const [loading, setLoading] = useState(true);
  const [menuOpen, setMenuOpen] = useState(false);
  const [showBackToTop, setShowBackToTop] = useState(false);
  const [auditModalOpen, setAuditModalOpen] = useState(false);
  const [expandedCardText, setExpandedCardText] = useState<string | null>(null);
  const [showDemoConcepts, setShowDemoConcepts] = useState(false);
  const reducedMotion = useReducedMotion();
  const [configMode, setConfigMode] = useState<"solutions" | "features">(
    "solutions",
  );
  const [solutionSearch, setSolutionSearch] = useState("");
  const [solutionFilter, setSolutionFilter] = useState("All");
  const [selectedSolutionId, setSelectedSolutionId] = useState("");
  const [selectedPackageId, setSelectedPackageId] = useState("");
  const [selectedAddonIds, setSelectedAddonIds] = useState<string[]>([]);
  const [selectedFeatureIds, setSelectedFeatureIds] = useState<string[]>([]);
  const [selectedServiceIds, setSelectedServiceIds] = useState<string[]>([]);
  const [currency, setCurrency] = useState<Currency>("NGN");
  const [estimate, setEstimate] = useState<Estimate | null>(null);
  const [estimateLoading, setEstimateLoading] = useState(false);
  const [estimateError, setEstimateError] = useState("");
  const [quoteBusy, setQuoteBusy] = useState(false);
  const [quoteMessage, setQuoteMessage] = useState("");
  const [quoteError, setQuoteError] = useState("");

  useEffect(() => {
    function updateBackToTopVisibility() {
      setShowBackToTop(window.scrollY > 320);
    }

    updateBackToTopVisibility();
    window.addEventListener("scroll", updateBackToTopVisibility, {
      passive: true,
    });
    return () => window.removeEventListener("scroll", updateBackToTopVisibility);
  }, []);

  const loadSiteData = useCallback(async () => {
    setLoading(true);
    setLoadError("");
    try {
      const [
        company,
        services,
        solutions,
        categories,
        professionalServices,
        projects,
      ] = await Promise.all([
        apiRequest<CompanyProfile>("/content/company"),
        apiRequest<Service[]>("/content/services"),
        apiRequest<Solution[]>("/catalog/solutions"),
        apiRequest<FeatureCategory[]>("/catalog/features"),
        apiRequest<ProfessionalService[]>("/catalog/professional-services"),
        apiRequest<Project[]>("/content/projects").catch(() => [] as Project[]),
      ]);
      setSiteData({
        company,
        services,
        solutions,
        categories,
        professionalServices,
        projects: Array.isArray(projects) ? projects : [],
      });
    } catch (error) {
      setLoadError(
        error instanceof Error ? error.message : "The site data could not load.",
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadSiteData();
  }, [loadSiteData]);

  const selectedSolution = useMemo(
    () =>
      siteData?.solutions.find(
        (solution) => solution.id === selectedSolutionId,
      ) ?? null,
    [siteData, selectedSolutionId],
  );

  const selectedPackage = useMemo(
    () =>
      selectedSolution?.packages.find(
        (item) => item.id === selectedPackageId,
      ) ?? null,
    [selectedSolution, selectedPackageId],
  );

  const selectedPreviewAddons = selectedSolution?.addons.filter((addon) => selectedAddonIds.includes(addon.id)) ?? [];
  const selectedPreviewFeatures = (siteData?.categories ?? []).flatMap((category) => category.features).filter((feature) => selectedFeatureIds.includes(feature.id));
  const selectedPreviewServices = (siteData?.professionalServices ?? []).filter((service) => selectedServiceIds.includes(service.id));

  const filteredSolutions = useMemo(() => {
    const query = solutionSearch.trim().toLowerCase();
    return (siteData?.solutions ?? []).filter((solution) => {
      const matchesSearch =
        !query ||
        `${solution.name} ${solution.tagline} ${solution.coreFeatures.join(" ")}`
          .toLowerCase()
          .includes(query);
      const matchesFilter =
        solutionFilter === "All" ||
        getSolutionGroup(solution) === solutionFilter;
      return matchesSearch && matchesFilter;
    });
  }, [siteData, solutionFilter, solutionSearch]);

  useEffect(() => {
    const term = solutionSearch.trim();
    if (term.length < 2 || !siteData) return;
    const timeout = window.setTimeout(() => {
      trackAnalyticsAction("SITE_SEARCH", { surface: "solutions", resultCount: filteredSolutions.length });
    }, 700);
    return () => window.clearTimeout(timeout);
  }, [filteredSolutions.length, siteData, solutionSearch]);

  const hasConfiguration =
    (configMode === "solutions" && Boolean(selectedPackageId)) ||
    (configMode === "features" &&
      (selectedFeatureIds.length > 0 || selectedServiceIds.length > 0));

  useEffect(() => {
    if (!siteData || !hasConfiguration) {
      setEstimate(null);
      setEstimateLoading(false);
      setEstimateError("");
      return;
    }

    const controller = new AbortController();
    setEstimateLoading(true);
    setEstimateError("");
    const timeout = window.setTimeout(async () => {
      const body = {
        currency,
        ...(configMode === "solutions"
          ? {
              solutionTemplateId: selectedSolution?.id,
              packageId: selectedPackageId || undefined,
              addonIds: selectedAddonIds,
            }
          : {
              features: selectedFeatureIds.map((featureId) => ({
                featureId,
                quantity: 1,
              })),
              proServiceIds: selectedServiceIds,
            }),
      };

      try {
        const nextEstimate = await apiRequest<Estimate>("/catalog/estimate", {
          method: "POST",
          body: JSON.stringify(body),
          signal: controller.signal,
        });
        setEstimate(nextEstimate);
      } catch (error) {
        if (!controller.signal.aborted) {
          setEstimateError(
            error instanceof Error
              ? error.message
              : "The estimate could not be calculated.",
          );
        }
      } finally {
        if (!controller.signal.aborted) setEstimateLoading(false);
      }
    }, 250);

    return () => {
      window.clearTimeout(timeout);
      controller.abort();
    };
  }, [
    configMode,
    currency,
    hasConfiguration,
    selectedAddonIds,
    selectedFeatureIds,
    selectedPackageId,
    selectedServiceIds,
    selectedSolution,
    siteData,
  ]);

  function chooseSolution(solution: Solution) {
    setSelectedSolutionId(solution.id);
    setSelectedPackageId(solution.packages[0]?.id ?? "");
    setSelectedAddonIds([]);
    setSelectedFeatureIds([]);
    setSelectedServiceIds([]);
    setConfigMode("solutions");
    setQuoteMessage("");
  }

  function toggleSelection(
    id: string,
    selected: string[],
    setSelected: (value: string[]) => void,
  ) {
    setSelected(
      selected.includes(id)
        ? selected.filter((item) => item !== id)
        : [...selected, id],
    );
    setQuoteMessage("");
  }

  async function submitQuote(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!estimate || !hasConfiguration) return;
    setQuoteBusy(true);
    setQuoteMessage("");
    setQuoteError("");

    const formData = new FormData(event.currentTarget);
    const projectSummary =
      configMode === "solutions"
        ? [
            selectedSolution?.name,
            selectedPackage?.name
              ? `Package: ${selectedPackage.name}`
              : undefined,
            selectedAddonIds.length
              ? `Add-ons: ${selectedSolution?.addons
                  .filter((addon) => selectedAddonIds.includes(addon.id))
                  .map((addon) => addon.name)
                  .join(", ")}`
              : undefined,
          ]
            .filter(Boolean)
            .join(" — ")
        : "Custom build from selected catalogue features and professional services.";

    const body = {
      clientName: String(formData.get("clientName") ?? "").trim(),
      clientEmail: String(formData.get("clientEmail") ?? "").trim(),
      clientPhone: String(formData.get("clientPhone") ?? "").trim() || undefined,
      companyName: String(formData.get("companyName") ?? "").trim() || undefined,
      projectSummary,
      currency,
      ...(configMode === "solutions"
        ? {
            solutionTemplateId: selectedSolution?.id,
            packageId: selectedPackageId,
            addonIds: selectedAddonIds,
          }
        : {
            features: selectedFeatureIds.map((featureId) => ({
              featureId,
              quantity: 1,
            })),
            proServiceIds: selectedServiceIds,
          }),
    };

    try {
      const response = await apiRequest<{ quoteNumber?: string }>(
        "/commerce/quotes",
        { method: "POST", body: JSON.stringify(body) },
      );
      setQuoteMessage(
        response.quoteNumber
          ? `Request received · ${response.quoteNumber}`
          : "Your request has been received.",
      );
      trackAnalyticsAction("QUOTE_SUBMITTED", { solution: configMode === "solutions" ? "catalogue" : "custom" });
      event.currentTarget.reset();
    } catch (error) {
      setQuoteError(
        error instanceof Error ? error.message : "Your request could not send.",
      );
    } finally {
      setQuoteBusy(false);
    }
  }

  const company = siteData?.company;
  const phone = company?.whatsapp || company?.phone || "+234 907 573 4956";
  const phoneDigits = phone.replace(/[^\d+]/g, "");
  const whatsappNumber = phoneDigits.replace(/\D/g, "");
  const email = "info@roarinsightcorp.com";

  return (
    <main className={configuratorOnly ? "landing-configurator-only" : undefined}>
      <div className="topline">
        <span>Technology for people doing real things</span>
        <a href={`mailto:${email}`}>
          Start a conversation <Icon name="arrow" size={15} />
        </a>
      </div>
      <header className="site-header">
        <a href="#home" className="brand" aria-label="RoarInsight home">
          <Image
            src={logoSrc}
            alt=""
            width={146}
            height={140}
            className="brand-logo"
            priority
          />
          <span>
            <strong>{company?.brandName || "RoarInsightCorp"}</strong>
            <small>Technology · Innovation · Education</small>
          </span>
        </a>
        <button
          type="button"
          className="mobile-menu"
          aria-label={menuOpen ? "Close navigation" : "Open navigation"}
          aria-expanded={menuOpen}
          onClick={() => setMenuOpen((open) => !open)}
        >
          <Icon name={menuOpen ? "close" : "menu"} />
        </button>
        <nav className={menuOpen ? "nav-links nav-open" : "nav-links"}>
          <a href="#home" onClick={() => setMenuOpen(false)}>Home</a>
          <Link href="/services" onClick={() => setMenuOpen(false)}>Services</Link>
          <Link href="/products" onClick={() => setMenuOpen(false)}>Products</Link>
          <Link href="/academy" onClick={() => setMenuOpen(false)}>Academy</Link>
          <Link href="/company" onClick={() => setMenuOpen(false)}>Company</Link>
          <Link className="nav-account" href="/login" onClick={() => setMenuOpen(false)}>Sign in</Link>
          <Link className="nav-cta" href="/contact" onClick={() => setMenuOpen(false)}>Get a quote <Icon name="arrow" size={16} /></Link>
        </nav>
      </header>

      <section className="hero section-shell" id="home">
        <div className="hero-copy">
          <div className="eyebrow"><span className="eyebrow-dot" /> BUILD THE FUTURE</div>
          <h1>Build the future.<br /><em>Don’t just use it.</em></h1>
          <p className="hero-lede">
            Practical software, AI and automation—designed around the real
            problem, not the latest trend.
          </p>
          <div className="hero-actions">
            <a className="button button-dark" href="#configure">
              Shape your solution <Icon name="arrow" size={17} />
            </a>
            <a className="text-link" href="#projects">
              See what we build <span>↓</span>
            </a>
            <button
              type="button"
              className="button button-outline-dark"
              onClick={() => setAuditModalOpen(true)}
            >
              Book a free audit <Icon name="arrow" size={16} />
            </button>
          </div>
          <div className="hero-proof">
            <div className="proof-avatars" aria-hidden="true">
              <span>A</span><span>AI</span><span>↗</span>
            </div>
            <p><strong>People first. Technology with purpose.</strong><br />From the first question to the working system.</p>
          </div>
        </div>
        <div className="hero-art" aria-label="Illustration of connected technology systems">
          <div className="art-glow" />
          <div className="art-grid" />
          <div className="art-label art-label-top"><span className="live-dot" /> SYSTEMS THAT WORK</div>
          <svg className="art-lines" viewBox="0 0 600 520" fill="none" aria-hidden="true">
            <path d="M95 260h142m0 0 80-112m-80 112 86 122m-86-122h171m-171 0L175 92m147 56h91m-5 234h93m-80-234 78-72" />
            <circle cx="95" cy="260" r="6" /><circle cx="237" cy="260" r="7" />
            <circle cx="317" cy="148" r="6" /><circle cx="323" cy="382" r="6" />
            <circle cx="408" cy="260" r="7" /><circle cx="408" cy="148" r="5" />
            <circle cx="501" cy="382" r="5" /><circle cx="486" cy="76" r="5" />
          </svg>
          <div className="art-card art-card-main">
            <div className="art-card-head"><span className="tiny-logo"><Icon name="spark" size={15} /></span><span>RoarInsight / LAB</span><span className="three-dots">•••</span></div>
            <div className="art-heading">From problem<br />to possibility.</div>
            <div className="art-visual">
              <div className="visual-orbit orbit-one" />
              <div className="visual-orbit orbit-two" />
              <div className="visual-center"><Icon name="brain" size={30} /></div>
              <span className="node node-one"><Icon name="data" size={16} /></span>
              <span className="node node-two"><Icon name="code" size={16} /></span>
              <span className="node node-three"><Icon name="automation" size={16} /></span>
            </div>
            <div className="art-chips"><span>AI / ML</span><span>SOFTWARE</span><span>AUTOMATION</span></div>
          </div>
          <div className="art-card art-card-float art-float-a">
            <span className="mini-icon orange"><Icon name="automation" size={16} /></span>
            <span><b>Less busywork</b><small>Workflows connected</small></span>
            <span className="mini-arrow">↗</span>
          </div>
          <div className="art-card art-card-float art-float-b">
            <span className="mini-icon green"><Icon name="data" size={16} /></span>
            <span><b>Clearer signals</b><small>Data into decisions</small></span>
          </div>
          <div className="art-label art-label-bottom">BUILT FOR THE REAL WORLD <span>↗</span></div>
        </div>
        <div className="hero-scroll"><span /> SCROLL TO EXPLORE</div>
      </section>

      <section className="trust-strip" aria-label="Our focus">
        <div className="trust-inner">
          <span className="trust-intro">ONE PRACTICAL PARTNER</span>
          <span><i>01</i> Build digital systems</span>
          <span><i>02</i> Automate the ordinary</span>
          <span><i>03</i> Grow technology creators</span>
        </div>
      </section>

      <section
        className="section section-work"
        id="work"
      >
        <div className="section-shell">
          <div className="section-heading">
            <div>
              <div className="eyebrow">HOW WE MAKE A DIFFERENCE</div>
              <h2>Useful technology.<br /><em>Measurable purpose.</em></h2>
            </div>
            <p>We combine engineering, research and teaching to solve the problem in front of you—and leave room for what comes next.</p>
          </div>
          {loadError && (
            <div className="api-alert" role="status">
              <span>{loadError}</span>
              <button type="button" onClick={() => void loadSiteData()}>Retry</button>
            </div>
          )}
          {loading && !siteData ? (
            <div className="loading-grid" aria-label="Loading services">
              {[1, 2, 3, 4].map((item) => <div className="loading-card" key={item} />)}
            </div>
          ) : siteData?.services.length ? (
            <StackedFeatureTabs services={siteData.services.slice(0, 4)} />
          ) : null}
          {siteData?.services.length === 0 && !loading && (
            <p className="empty-note">No published services are available yet.</p>
          )}
        </div>
      </section>

      <section className="section section-projects" id="projects">
        <div className="section-shell">
          <div className="section-heading project-heading">
            <div>
              <div className="eyebrow">SELECTED WORK · EVIDENCE FIRST</div>
              <h2>Good work speaks<br /><em>in specifics.</em></h2>
            </div>
            <p>Explore verified work or clearly labeled demo concepts—without presenting ideas as client results.</p>
          </div>
          <div className="filter-chips project-view-toggle" role="tablist" aria-label="Portfolio examples">
            <button
              type="button"
              role="tab"
              id="verified-work-tab"
              className={`filter-chip ${!showDemoConcepts ? "selected" : ""}`}
              aria-selected={!showDemoConcepts}
              aria-controls="portfolio-panel"
              onClick={() => setShowDemoConcepts(false)}
            >
              Verified work
            </button>
            <button
              type="button"
              role="tab"
              id="demo-concepts-tab"
              className={`filter-chip ${showDemoConcepts ? "selected" : ""}`}
              aria-selected={showDemoConcepts}
              aria-controls="portfolio-panel"
              onClick={() => setShowDemoConcepts(true)}
            >
              Demo Concepts & Architectures
            </button>
          </div>
          {showDemoConcepts && (
            <p className="project-disclaimer">
              Illustrative prototypes and product architecture—not verified client deliveries.
            </p>
          )}
          <AnimatePresence mode="wait">
            <motion.div
              animate={{ opacity: 1, y: 0 }}
              aria-labelledby={showDemoConcepts ? "demo-concepts-tab" : "verified-work-tab"}
              className="project-grid"
              exit={reducedMotion ? undefined : { opacity: 0, y: -8 }}
              id="portfolio-panel"
              initial={reducedMotion ? false : { opacity: 0, y: 8 }}
              key={showDemoConcepts ? "demo-concepts" : "verified-work"}
              role="tabpanel"
              tabIndex={0}
              transition={reducedMotion ? { duration: 0 } : { duration: 0.22, ease: "easeOut" }}
            >
              {(() => {
                const cmsProjects = siteData?.projects ?? [];
                const cmsVerified = cmsProjects
                  .filter((p) => p.evidenceLevel === "VERIFIED")
                  .map<PortfolioCard>((p) => ({
                    slug: p.slug,
                    title: p.title,
                    badge: `VERIFIED · ${p.category.toUpperCase()}`,
                    summary: p.summary,
                    stack: p.stack,
                    fromCms: true,
                    artwork: inferArtwork(p.slug, p.category),
                  }));
                const cmsDemo = cmsProjects
                  .filter((p) => p.evidenceLevel !== "VERIFIED")
                  .map<PortfolioCard>((p) => ({
                    slug: p.slug,
                    title: p.title,
                    badge: `${p.evidenceLevel.replaceAll("_", " ")} · ${p.category.toUpperCase()}`,
                    summary: p.summary,
                    stack: p.stack,
                    fromCms: true,
                    artwork: inferArtwork(p.slug, p.category),
                  }));
                const cards = showDemoConcepts
                  ? cmsDemo.length > 0
                    ? cmsDemo
                    : demoConcepts
                  : cmsVerified.length > 0
                    ? cmsVerified
                    : verifiedWork;
                return cards;
              })().map((card, index) => (
                <motion.article
                  animate={{ opacity: 1, y: 0 }}
                  className={`project-card project-card-${index + 1}${expandedCardText === `project:${card.slug}` ? " text-expanded" : ""}`}
                  initial={reducedMotion ? false : { opacity: 0, y: 12 }}
                  key={card.slug}
                  transition={
                    reducedMotion
                      ? { duration: 0 }
                      : { duration: 0.3, delay: index * 0.06, ease: "easeOut" }
                  }
                >
                  <PortfolioArtwork card={card} />
                  <div className="project-content">
                    <div className="project-meta">
                      <span className="project-badge">{card.badge}</span>
                      <button
                        type="button"
                        className="card-text-toggle"
                        aria-label={expandedCardText === `project:${card.slug}` ? "Use standard text size" : "Enlarge card text"}
                        aria-pressed={expandedCardText === `project:${card.slug}`}
                        onClick={() => setExpandedCardText((current) => current === `project:${card.slug}` ? null : `project:${card.slug}`)}
                      >
                        {expandedCardText === `project:${card.slug}` ? "A-" : "A+"}
                      </button>
                    </div>
                    <h3>{card.title}</h3>
                    <p>{card.summary}</p>
                    <div className="stack-tags">{card.stack.map((item) => <span key={item}>{item}</span>)}</div>
                    {card.fromCms && (
                      <Link
                        className="text-link project-discuss-link"
                        href={`/projects/${encodeURIComponent(card.slug)}`}
                      >
                        Read case study <Icon name="arrow" size={15} />
                      </Link>
                    )}
                    {showDemoConcepts && (
                      <a
                        className="text-link project-discuss-link"
                        href={`https://wa.me/${whatsappNumber}?text=${encodeURIComponent(`Hi RoarInsight, I'd like to discuss the ${card.title} concept.`)}`}
                        target="_blank"
                        rel="noreferrer"
                      >
                        Discuss this concept <Icon name="arrow" size={15} />
                      </a>
                    )}
                  </div>
                </motion.article>
              ))}
            </motion.div>
          </AnimatePresence>
        </div>
      </section>

      <section className="section configure-section" id="configure">
        <div className="section-shell">
          <div className="configure-intro">
            <div>
              <div className="eyebrow">SOLUTION CONFIGURATOR</div>
              <h2>Shape the solution.<br /><em>Preview the build.</em></h2>
            </div>
            <p>Choose a starting solution or build from individual capabilities. Your live preview and estimate update as you shape the scope.</p>
          </div>

          <div className="config-workspace">
            <div className="config-main">
              <div className="config-tabs" role="tablist" aria-label="Choose a configuration method">
                <button
                  type="button"
                  role="tab"
                  aria-selected={configMode === "solutions"}
                  className={configMode === "solutions" ? "config-tab active" : "config-tab"}
                  onClick={() => { setConfigMode("solutions"); setSelectedFeatureIds([]); setSelectedServiceIds([]); setQuoteMessage(""); }}
                >
                  <span className="tab-index">01</span> Start with a solution
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={configMode === "features"}
                  className={configMode === "features" ? "config-tab active" : "config-tab"}
                  onClick={() => { setConfigMode("features"); setSelectedSolutionId(""); setSelectedPackageId(""); setSelectedAddonIds([]); setQuoteMessage(""); }}
                >
                  <span className="tab-index">02</span> Build from features
                </button>
              </div>

              {loading && !siteData ? (
                <div className="config-loading">Connecting to the live catalogue…</div>
              ) : !siteData ? (
                <div className="config-load-error">
                  <Icon name="layers" size={25} />
                  <h3>Catalogue unavailable</h3>
                  <p>Connect the frontend to the RoarInsight API to browse the available solutions.</p>
                  <button className="button button-outline" type="button" onClick={() => void loadSiteData()}>Try again</button>
                </div>
              ) : configMode === "solutions" ? (
                <div className="solution-picker">
                  <div className="picker-tools">
                    <label className="search-field">
                      <span className="sr-only">Search solutions</span>
                      <input value={solutionSearch} onChange={(event) => setSolutionSearch(event.target.value)} placeholder="Search solutions…" />
                      <span aria-hidden="true">⌕</span>
                    </label>
                    <div className="filter-chips" aria-label="Filter solutions">
                      {["All", "Web & business", "Business systems", "AI", "Security", "Education"].map((filter) => (
                        <button
                          key={filter}
                          type="button"
                          className={solutionFilter === filter ? "filter-chip selected" : "filter-chip"}
                          onClick={() => setSolutionFilter(filter)}
                        >
                          {filter}
                        </button>
                      ))}
                    </div>
                  </div>
                  <div className="solution-list">
                    {filteredSolutions.map((solution) => (
                      <button
                        key={solution.id}
                        type="button"
                        className={selectedSolutionId === solution.id ? "solution-option chosen" : "solution-option"}
                        onClick={() => chooseSolution(solution)}
                      >
                        <span className="solution-code">{solution.code}</span>
                        <span className="solution-option-copy">
                          <strong>{solution.name}</strong>
                          <small>{solution.tagline}</small>
                        </span>
                        <span className="solution-option-end">
                          {selectedSolutionId === solution.id ? <Icon name="check" size={19} /> : <Icon name="plus" size={19} />}
                        </span>
                      </button>
                    ))}
                    {filteredSolutions.length === 0 && <p className="empty-note">No solutions match that search.</p>}
                  </div>

                  {selectedSolution && (
                    <div className="solution-details">
                      <div className="details-heading">
                        <span>CONFIGURE YOUR BUILD</span>
                        <button type="button" className="clear-selection" onClick={() => { setSelectedSolutionId(""); setSelectedPackageId(""); setSelectedAddonIds([]); setEstimate(null); }}>
                          Clear <Icon name="close" size={14} />
                        </button>
                      </div>
                      <div className="solution-summary">
                        <h3>{selectedSolution.name}</h3>
                        <p>{selectedSolution.tagline}</p>
                      </div>
                      <div className="config-subhead"><span>Choose a package</span><small>Estimate updates in the panel</small></div>
                      <div className="package-grid">
                        {selectedSolution.packages.map((pkg) => (
                          <button
                            type="button"
                            key={pkg.id}
                            className={selectedPackageId === pkg.id ? "package-option selected" : "package-option"}
                            onClick={() => { setSelectedPackageId(pkg.id); setQuoteMessage(""); }}
                          >
                            <span className="package-check"><Icon name="check" size={14} /></span>
                            <strong>{pkg.name}</strong>
                            <small>{pkg.positioning}</small>
                          </button>
                        ))}
                      </div>
                      {selectedSolution.coreFeatures.length > 0 && (
                        <details className="core-features">
                          <summary>Included foundation <span>{selectedSolution.coreFeatures.length} capabilities</span></summary>
                          <ul>{selectedSolution.coreFeatures.map((feature) => <li key={feature}><Icon name="check" size={15} />{feature}</li>)}</ul>
                        </details>
                      )}
                      <div className="config-subhead addon-subhead"><span>Make it yours</span><small>Optional add-ons</small></div>
                      {selectedSolution.addons.length > 0 ? (
                        <div className="addon-list">
                          {selectedSolution.addons.map((addon) => (
                            <label className="addon-option" key={addon.id}>
                              <input
                                type="checkbox"
                                checked={selectedAddonIds.includes(addon.id)}
                                onChange={() => toggleSelection(addon.id, selectedAddonIds, setSelectedAddonIds)}
                              />
                              <span className="custom-check"><Icon name="check" size={13} /></span>
                              <span className="addon-name">{addon.name}<small>{addon.billingLabel || formatPricingModel(addon.pricingModel)}</small></span>
                            </label>
                          ))}
                        </div>
                      ) : (
                        <p className="empty-note">This solution has no optional add-ons listed.</p>
                      )}
                      {selectedSolution.notes && <p className="solution-note">{selectedSolution.notes}</p>}
                    </div>
                  )}
                </div>
              ) : (
                <div className="feature-builder">
                  <div className="feature-builder-intro">
                    <span className="builder-icon"><Icon name="layers" size={20} /></span>
                      <span><strong>Compose a bespoke scope</strong><small>Choose capabilities; the estimate appears in the panel alongside your selections.</small></span>
                  </div>
                  {siteData.categories.map((category) => (
                    <details className="feature-category" key={category.id}>
                      <summary>
                        <span><strong>{category.name}</strong><small>{category.description}</small></span>
                        <span className="category-count">{category.features.length} <b>+</b></span>
                      </summary>
                      <div className="feature-list">
                        {category.features.map((feature) => (
                          <FeatureOption
                            key={feature.id}
                            feature={feature}
                            checked={selectedFeatureIds.includes(feature.id)}
                            onChange={() => toggleSelection(feature.id, selectedFeatureIds, setSelectedFeatureIds)}
                          />
                        ))}
                      </div>
                    </details>
                  ))}
                  {siteData.professionalServices.length > 0 && (
                    <details className="feature-category">
                      <summary>
                        <span><strong>Professional services</strong><small>Discovery, design, integrations, deployment and support.</small></span>
                        <span className="category-count">{siteData.professionalServices.length} <b>+</b></span>
                      </summary>
                      <div className="feature-list">
                        {siteData.professionalServices.map((service) => (
                          <label className="feature-option" key={service.id}>
                            <CatalogViewTracker
                              entityType="ProfessionalServiceItem"
                              entityId={service.id}
                              eventType="SERVICE_VIEW"
                            />
                            <input
                              type="checkbox"
                              checked={selectedServiceIds.includes(service.id)}
                              onChange={() => toggleSelection(service.id, selectedServiceIds, setSelectedServiceIds)}
                            />
                            <span className="custom-check"><Icon name="check" size={13} /></span>
                            <span className="feature-copy"><strong>{service.name}</strong><small>{service.billingScope}</small></span>
                          </label>
                        ))}
                      </div>
                    </details>
                  )}
                </div>
              )}
            </div>

            <aside className="estimate-panel">
              <div className="estimate-top">
                <div className="eyebrow">YOUR CONFIGURATION</div>
                <h3>Scope & estimate</h3>
                <div className="currency-toggle" aria-label="Estimate currency">
                  {(["NGN", "USD"] as Currency[]).map((item) => (
                    <button key={item} type="button" className={currency === item ? "currency-active" : ""} onClick={() => setCurrency(item)}>{item}</button>
                  ))}
                </div>
              </div>
              <div className="config-preview" aria-live="polite">
                <div className="config-preview-visual" aria-hidden="true">
                  <i className="config-preview-orbit config-preview-orbit-one" />
                  <i className="config-preview-orbit config-preview-orbit-two" />
                  <span><Icon name={configMode === "solutions" ? "layers" : "automation"} size={22} /></span>
                </div>
                <div className="config-preview-copy">
                  <div className="eyebrow">LIVE BUILD PREVIEW</div>
                  <strong>{configMode === "solutions" ? selectedSolution?.name || "Choose a solution" : "Custom solution"}</strong>
                  <p>{configMode === "solutions"
                    ? selectedSolution
                      ? selectedPackage?.name || "Choose a package to shape the scope"
                      : "Your preview updates as you choose a solution and package."
                    : selectedFeatureIds.length + selectedServiceIds.length > 0
                      ? `${selectedFeatureIds.length + selectedServiceIds.length} items selected for your build.`
                      : "Start with the capabilities and services your team needs."}</p>
                  <div className="config-preview-items">
                    {(configMode === "solutions"
                      ? [selectedPackage?.name, ...(selectedSolution?.coreFeatures.slice(0, 2) ?? []), ...selectedPreviewAddons.map((addon) => addon.name)]
                      : [...selectedPreviewFeatures.map((feature) => feature.name), ...selectedPreviewServices.map((service) => service.name)]
                    ).filter((item): item is string => Boolean(item)).slice(0, 4).map((item) => <span key={item}>{item}</span>)}
                    {!hasConfiguration && <span className="config-preview-empty">Choose options to see them here</span>}
                  </div>
                </div>
              </div>
              <div className="estimate-content">
                {!hasConfiguration && (
                  <div className="estimate-empty">
                    <div className="estimate-empty-icon"><Icon name="layers" size={24} /></div>
                    <strong>Your build, your call.</strong>
                    <p>Select a solution package or add features to see an indicative estimate.</p>
                    <span>↖ START WITH THE MENU</span>
                  </div>
                )}
                {hasConfiguration && estimateLoading && (
                  <div className="estimate-pending"><span className="spinner" /> Updating estimate…</div>
                )}
                {estimateError && <p className="estimate-error" role="alert">{estimateError}</p>}
                {estimate && !estimateLoading && (
                  <>
                    <div className="estimate-list">
                      {estimate.lines.map((line, index) => (
                        <div className="estimate-line" key={`${line.title}-${index}`}>
                          <span><strong>{line.title}</strong><small>{formatPricingModel(line.pricingModel)}{line.isStartingPrice ? " · starting price" : ""}</small></span>
                          <b>{formatPrice(estimate.currency === "NGN" ? line.unitPriceNgn * line.quantity : line.unitPriceUsd * line.quantity, estimate.currency)}</b>
                        </div>
                      ))}
                    </div>
                    <div className="estimate-totals">
                      <div><span>One-time estimate</span><b>{formatPrice(estimate.estimatedOneTimeTotal, estimate.currency)}</b></div>
                      {estimate.estimatedMonthlyTotal > 0 && <div><span>Monthly estimate</span><b>{formatPrice(estimate.estimatedMonthlyTotal, estimate.currency)}<small> / mo</small></b></div>}
                    </div>
                    {estimate.hasCustomOrStartingPrice && (
                      <p className="estimate-caveat"><Icon name="spark" size={15} /> Some items are starting-price or custom-scoped. We’ll confirm them after discovery.</p>
                    )}
                    <p className="estimate-footnote">{estimate.commercialNote}</p>
                  </>
                )}
              </div>
              {hasConfiguration && estimate && !estimateLoading && (
                <form className="quote-form" onSubmit={submitQuote}>
                  <div className="quote-form-title"><span>MAKE IT A CONVERSATION</span><strong>Request a tailored quote</strong></div>
                  <label>
                    <span>Your name</span>
                    <input name="clientName" required minLength={2} placeholder="Name" />
                  </label>
                  <label>
                    <span>Email address</span>
                    <input name="clientEmail" type="email" required placeholder="you@company.com" />
                  </label>
                  <div className="quote-form-row">
                    <label>
                      <span>Phone <small>optional</small></span>
                      <input name="clientPhone" type="tel" placeholder="+234" />
                    </label>
                    <label>
                      <span>Company <small>optional</small></span>
                      <input name="companyName" placeholder="Company" />
                    </label>
                  </div>
                  {quoteError && <p className="form-message form-error" role="alert">{quoteError}</p>}
                  {quoteMessage && <p className="form-message form-success" role="status">{quoteMessage}</p>}
                  <button className="button button-orange quote-submit" type="submit" disabled={quoteBusy}>
                    {quoteBusy ? "Sending request…" : "Request my quote"} <Icon name="arrow" size={17} />
                  </button>
                  <small className="quote-privacy">Your details are only used to respond to this request.</small>
                </form>
              )}
            </aside>
          </div>
          <p className="catalogue-disclaimer">Your estimate appears alongside your selected scope. Final pricing depends on requirements, integrations, infrastructure, data, security and deployment. AI, cloud and provider usage may be billed separately. Once a quote is approved, eligible projects can choose a one-off or monthly PayTrain payment plan.</p>
        </div>
      </section>

      <section className="education-band">
        <div className="section-shell education-inner">
          <div className="education-illustration" aria-hidden="true">
            <div className="edu-orbit edu-orbit-one" /><div className="edu-orbit edu-orbit-two" />
            <span className="edu-book"><Icon name="education" size={34} /></span>
            <span className="edu-star">✳</span><span className="edu-dot" />
          </div>
          <div className="education-copy">
            <div className="eyebrow">ROARINSIGHT FUTURE TECH ACADEMY</div>
            <h2>Learn it. Build it.<br /><em>Change it.</em></h2>
            <p>Practical technology education that helps young people become creators—not just consumers—of technology.</p>
            <a className="text-link" href={`mailto:${email}?subject=${encodeURIComponent("Future Tech Academy")}`}>Explore learning together <Icon name="arrow" size={16} /></a>
          </div>
          <div className="academy-topics">
            {["Coding & Python", "Artificial intelligence", "Robotics & STEM", "Digital creativity"].map((item, index) => (
              <div key={item}><span>0{index + 1}</span><strong>{item}</strong><Icon name="arrow" size={15} /></div>
            ))}
          </div>
        </div>
      </section>

      <section className="cta-section">
        <div className="section-shell cta-inner">
          <span className="cta-asterisk">✳</span>
          <div className="eyebrow">YOUR IDEA. OUR TECHNOLOGY. REAL IMPACT.</div>
          <h2>What could we<br /><em>build together?</em></h2>
          <p>Tell us the challenge. We’ll help you find a practical next step.</p>
          <div className="cta-actions">
            <a className="button button-dark" href="#configure">Configure a solution <Icon name="arrow" size={17} /></a>
            <button
              type="button"
              className="button button-orange"
              onClick={() => setAuditModalOpen(true)}
            >
              Book a free 15-minute audit
            </button>
          </div>
        </div>
      </section>

      <footer className="site-footer">
        <div className="section-shell">
          <div className="footer-main">
            <div className="footer-brand">
              <a href="#home" className="brand">
                <Image
                  src={logoSrc}
                  alt=""
                  width={146}
                  height={140}
                  className="brand-logo"
                />
                <span><strong>{company?.brandName || "RoarInsightCorp"}</strong><small>Build the Future.</small></span>
              </a>
              <p>{company?.shortSummary || "We build technology, empower people, and transform ideas into impact."}</p>
            </div>
            <div className="footer-links">
              <div><span>EXPLORE</span><Link href="/services">Technology services</Link><Link href="/articles">Journal &amp; notes</Link><Link href="/academy">Future Tech Academy</Link><Link href="/certificates/verify">Verify certificate</Link><Link href="/shop">Digital products</Link><a href="#projects">Selected work</a><a href="#configure">Configure a build</a></div>
              <div><span>GET IN TOUCH</span><Link href="/contact">Contact &amp; workflow audit</Link><a href={`mailto:${email}`}>{email}</a><a href={`tel:${phoneDigits}`}>{phone}</a><small>{company?.location || "Nigeria"}</small></div>
              <div>
                <span>FOLLOW</span>
                {socialProfiles.map(({ label, href }) => (
                  <a key={label} href={href} target="_blank" rel="noopener noreferrer">
                    {label} <Icon name="arrow" size={14} />
                  </a>
                ))}
              </div>
            </div>
          </div>
          <div className="footer-bottom">
            <span>© {new Date().getFullYear()} {company?.brandName || "RoarInsightCorp"}</span>
            <span>Technology that solves. Skills that unlock.</span>
            <a href="#home">Back to top ↑</a>
          </div>
        </div>
      </footer>
      <AuditInquiryModal
        open={auditModalOpen}
        onClose={() => setAuditModalOpen(false)}
      />
      {showBackToTop && (
        <button
          type="button"
          className="back-to-top"
          aria-label="Back to top"
          onClick={() => {
            const reduceMotion = window.matchMedia(
              "(prefers-reduced-motion: reduce)",
            ).matches;
            window.scrollTo({
              top: 0,
              behavior: reduceMotion ? "auto" : "smooth",
            });
          }}
        >
          <span aria-hidden="true">↑</span>
          <span>Back to top</span>
        </button>
      )}
    </main>
  );
}

function FeatureOption({
  feature,
  checked,
  onChange,
}: {
  feature: CatalogFeature;
  checked: boolean;
  onChange: () => void;
}) {
  return (
    <label className="feature-option">
      <input type="checkbox" checked={checked} onChange={onChange} />
      <span className="custom-check"><Icon name="check" size={13} /></span>
      <span className="feature-copy"><strong>{feature.name}</strong><small>{feature.includes} · {feature.billingUnit || formatPricingModel(feature.pricingModel)}</small></span>
    </label>
  );
}
