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
import { CatalogViewTracker } from "@/components/catalog-view-tracker";
import { StackedFeatureTabs } from "@/components/StackedFeatureTabs";

type SiteData = {
  company: CompanyProfile;
  services: Service[];
  projects: Project[];
  solutions: Solution[];
  categories: FeatureCategory[];
  professionalServices: ProfessionalService[];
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

const evidenceLabel: Record<string, string> = {
  VERIFIED: "Verified experience",
  STRONGLY_SUPPORTED: "Strongly supported",
  DEVELOPING: "Developing",
  EXPERIMENTAL: "Experimental",
};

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

export function LandingPage() {
  const [siteData, setSiteData] = useState<SiteData | null>(null);
  const [loadError, setLoadError] = useState("");
  const [loading, setLoading] = useState(true);
  const [menuOpen, setMenuOpen] = useState(false);
  const [showBackToTop, setShowBackToTop] = useState(false);
  const [expandedCardText, setExpandedCardText] = useState<string | null>(null);
  const [activeProjectIndex, setActiveProjectIndex] = useState(0);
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
        projects,
        solutions,
        categories,
        professionalServices,
      ] = await Promise.all([
        apiRequest<CompanyProfile>("/content/company"),
        apiRequest<Service[]>("/content/services"),
        apiRequest<Project[]>("/content/projects?featured=true"),
        apiRequest<Solution[]>("/catalog/solutions"),
        apiRequest<FeatureCategory[]>("/catalog/features"),
        apiRequest<ProfessionalService[]>("/catalog/professional-services"),
      ]);
      setSiteData({
        company,
        services,
        projects,
        solutions,
        categories,
        professionalServices,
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
  const featuredProjects = (siteData?.projects ?? []).slice(0, 4);
  const safeActiveProjectIndex = Math.min(
    activeProjectIndex,
    Math.max(0, featuredProjects.length - 1),
  );
  const phone = company?.whatsapp || company?.phone || "+234 907 573 4956";
  const phoneDigits = phone.replace(/[^\d+]/g, "");
  const email = company?.email || "roarinsight.corp@gmail.com";

  return (
    <main>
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
          <a href="#work" onClick={() => setMenuOpen(false)}>What we do</a>
          <a href="#projects" onClick={() => setMenuOpen(false)}>Selected work</a>
          <a href="#configure" onClick={() => setMenuOpen(false)}>Solutions</a>
          <Link href="/shop" onClick={() => setMenuOpen(false)}>Shop</Link>
          <Link href="/academy" onClick={() => setMenuOpen(false)}>Academy</Link>
          <a href="#approach" onClick={() => setMenuOpen(false)}>Our approach</a>
          <a className="nav-account" href="/login" onClick={() => setMenuOpen(false)}>Sign in</a>
          <a className="nav-cta" href="#configure" onClick={() => setMenuOpen(false)}>
            Configure a build <Icon name="arrow" size={16} />
          </a>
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
        className="section section-work bg-gradient-to-b from-[#BCE0FD] via-[#D8EEFE] to-[#EAF5FF]"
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
            <StackedFeatureTabs services={siteData.services} />
          ) : null}
          {siteData && siteData.services.length > 5 && (
            <div className="mt-8 border-t border-[#123c32]/10 pt-5">
              <p className="mb-3 text-[9px] font-semibold uppercase tracking-[.14em] text-[#587167]">
                More of what we do
              </p>
              <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
                {siteData.services.slice(5).map((service) => (
                  <details
                    className="rounded-xl border border-white/80 bg-white/55 p-4 open:bg-white"
                    key={service.slug}
                  >
                    <CatalogViewTracker
                      entityType="ServiceOffering"
                      entityId={service.id}
                      eventType="SERVICE_VIEW"
                    />
                    <summary className="cursor-pointer list-none text-sm font-bold text-[#173c32]">
                      <span className="mr-2 text-[9px] font-medium uppercase tracking-[.1em] text-[#8a6852]">
                        {service.domain}
                      </span>
                      {service.title}
                      <span className="float-right text-[#b65f3a]" aria-hidden="true">+</span>
                    </summary>
                    <p className="mb-0 mt-3 text-xs leading-relaxed text-[#5f7067]">
                      {service.shortSummary}
                    </p>
                    {service.deliverables.length > 0 && (
                      <ul className="mb-0 mt-3 list-disc space-y-1 pl-4 text-[10px] text-[#68786f]">
                        {service.deliverables.slice(0, 3).map((deliverable) => (
                          <li key={deliverable}>{deliverable}</li>
                        ))}
                      </ul>
                    )}
                  </details>
                ))}
              </div>
            </div>
          )}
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
            <p>Research, operational builds and completed work—clearly distinguished, with no inflated promises.</p>
          </div>
          <div className="project-grid homepage-project-stack">
            {featuredProjects.map((project, index) => {
              const isActive = index === safeActiveProjectIndex;
              const stackDepth = Math.abs(index - safeActiveProjectIndex);

              return (
                <article
                  className={`project-card project-card-${index + 1}${isActive ? " project-card-active" : ""}${expandedCardText === `project:${project.slug}` ? " text-expanded" : ""}`}
                  data-active={isActive}
                  data-stack-depth={stackDepth}
                  key={project.slug}
                >
                  <div className={`project-art project-art-${index + 1}`}>
                    <div className="project-art-tag">{project.category} <span>↗</span></div>
                    {index === 0 && (
                      <div className="phishing-graphic">
                        <div className="scan-ring ring-a" /><div className="scan-ring ring-b" />
                        <span className="scan-core"><Icon name="shield" size={28} /></span>
                        <span className="scan-point point-a" /><span className="scan-point point-b" />
                        <span className="scan-point point-c" /><span className="scan-point point-d" />
                        <div className="scan-caption">URL SIGNALS <b>ANALYSED</b></div>
                      </div>
                    )}
                    {index === 1 && (
                      <div className="flow-graphic">
                        <div className="flow-node"><span>01</span>INBOX</div>
                        <i />
                        <div className="flow-node flow-node-active"><span>02</span>n8n</div>
                        <i />
                        <div className="flow-node"><span>03</span>DATA</div>
                        <div className="flow-orbit">AUTOMATED FLOW <span>↗</span></div>
                      </div>
                    )}
                    {index === 2 && (
                      <div className="cells-graphic">
                        <div className="cell-grid">{Array.from({ length: 25 }, (_, cell) => <i key={cell} />)}</div>
                        <div className="cell-label">IMAGE CLASSIFICATION <span>RESEARCH</span></div>
                      </div>
                    )}
                    {index > 2 && (
                      <div className="archive-graphic">
                        <div className="archive-big">17<span>k+</span></div>
                        <div className="archive-lines"><i /><i /><i /><i /></div>
                        <div className="archive-label">RECORDS CLEANED <span>PYTHON · PANDAS</span></div>
                      </div>
                    )}
                  </div>
                  <div className="project-content">
                    <div className="project-meta">
                      <span>{project.projectStatus}</span>
                      <span>{evidenceLabel[project.evidenceLevel] || project.evidenceLevel}</span>
                      <button
                        type="button"
                        className="card-text-toggle"
                        aria-label={expandedCardText === `project:${project.slug}` ? "Use standard text size" : "Enlarge card text"}
                        aria-pressed={expandedCardText === `project:${project.slug}`}
                        onClick={() => setExpandedCardText((current) => current === `project:${project.slug}` ? null : `project:${project.slug}`)}
                      >
                        {expandedCardText === `project:${project.slug}` ? "A-" : "A+"}
                      </button>
                    </div>
                    <h3>{project.title}</h3>
                    <p>{project.summary}</p>
                    <div className="stack-tags">{project.stack.slice(0, 4).map((item) => <span key={item}>{item}</span>)}</div>
                  </div>
                </article>
              );
            })}
          </div>
          {featuredProjects.length > 1 && (
            <div
              aria-label="Navigate selected work"
              className="project-deck-controls"
              role="group"
            >
              <button
                aria-label="Previous project"
                onClick={() =>
                  setActiveProjectIndex((current) =>
                    current === 0 ? featuredProjects.length - 1 : current - 1,
                  )
                }
                type="button"
              >
                <span aria-hidden="true">←</span> Previous
              </button>
              <span aria-live="polite">
                {safeActiveProjectIndex + 1} / {featuredProjects.length}
              </span>
              <button
                aria-label="Next project"
                onClick={() =>
                  setActiveProjectIndex((current) =>
                    current === featuredProjects.length - 1 ? 0 : current + 1,
                  )
                }
                type="button"
              >
                Next <span aria-hidden="true">→</span>
              </button>
            </div>
          )}
          {siteData && siteData.projects.length === 0 && (
            <p className="empty-note">No featured projects are published yet.</p>
          )}
        </div>
      </section>

      <section className="section configure-section" id="configure">
        <div className="section-shell">
          <div className="configure-intro">
            <div>
              <div className="eyebrow">A STARTING POINT, NOT A STRAITJACKET</div>
              <h2>Choose what matters.<br /><em>We’ll shape the rest.</em></h2>
            </div>
            <p>Pick a solution, then tune the scope. Or start from a blank canvas and combine the capabilities you need.</p>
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
                  <p>Connect the frontend to the RoarInsight API to explore solutions and indicative pricing.</p>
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
                      <div className="config-subhead"><span>Choose a package</span><small>One package to start</small></div>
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
                            <b>
                              {pkg.isCustomQuote || pkg.priceNgn == null
                                ? "Custom quote"
                                : `${pkg.isStartingPrice ? "From " : ""}${formatPrice(currency === "NGN" ? pkg.priceNgn : pkg.priceUsd ?? 0, currency)}`}
                            </b>
                            {pkg.pricingNote && <small>{pkg.pricingNote}</small>}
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
                              <b>{addon.isStartingPrice ? "From " : ""}{formatPrice(currency === "NGN" ? addon.priceNgn : addon.priceUsd, currency)}</b>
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
                    <span><strong>Compose a bespoke scope</strong><small>Choose capabilities from the live feature catalogue.</small></span>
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
                            currency={currency}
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
                            <span className="feature-price">{service.isStartingPrice ? "From " : ""}{formatPrice(currency === "NGN" ? service.priceNgn : service.priceUsd, currency)}</span>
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
          <p className="catalogue-disclaimer">Indicative starting prices only—not a fixed quote. Final scope and pricing depend on requirements, integrations, infrastructure, data, security and deployment. AI, cloud and provider usage may be billed separately.</p>
        </div>
      </section>

      <section className="section approach-section" id="approach">
        <div className="section-shell approach-shell">
          <div className="approach-copy">
            <div className="eyebrow">START WITH THE PROBLEM</div>
            <h2>Thoughtful at the start.<br /><em>Ready to grow.</em></h2>
            <p>We don’t start with technology. We start by understanding the people, process and outcome—then choose the right tools for the job.</p>
            <a className="button button-light" href="#configure">Let’s map your idea <Icon name="arrow" size={17} /></a>
          </div>
          <div className="process-list">
            {(company?.serviceProcess ?? [
              { step: "01", title: "Discovery", summary: "Understand the problem, users and constraints." },
              { step: "02", title: "Research & strategy", summary: "Find the right solution—not just a technology." },
              { step: "03", title: "Design & build", summary: "Shape the experience, then make it work." },
              { step: "04", title: "Test & improve", summary: "Validate, deploy and keep making it better." },
            ]).map((step) => (
              <div className="process-step" key={step.step}>
                <span className="process-number">{step.step}</span>
                <div><strong>{step.title}</strong><small>{step.summary}</small></div>
                <span className="process-mark">↗</span>
              </div>
            ))}
          </div>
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
            <a className="button button-outline-dark" href={`https://wa.me/${phoneDigits.replace("+", "")}`} target="_blank" rel="noreferrer">Chat on WhatsApp</a>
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
              <div><span>EXPLORE</span><Link href="/services">Technology services</Link><Link href="/academy">Future Tech Academy</Link><Link href="/shop">Digital products</Link><a href="#projects">Selected work</a><a href="#configure">Configure a build</a></div>
              <div><span>GET IN TOUCH</span><a href={`mailto:${email}`}>{email}</a><a href={`tel:${phoneDigits}`}>{phone}</a><small>{company?.location || "Nigeria"}</small></div>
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
  currency,
  checked,
  onChange,
}: {
  feature: CatalogFeature;
  currency: Currency;
  checked: boolean;
  onChange: () => void;
}) {
  return (
    <label className="feature-option">
      <input type="checkbox" checked={checked} onChange={onChange} />
      <span className="custom-check"><Icon name="check" size={13} /></span>
      <span className="feature-copy"><strong>{feature.name}</strong><small>{feature.includes} · {feature.billingUnit || formatPricingModel(feature.pricingModel)}</small></span>
      <span className="feature-price">{feature.isStartingPrice ? "From " : ""}{formatPrice(currency === "NGN" ? feature.priceNgn : feature.priceUsd, currency)}</span>
    </label>
  );
}
