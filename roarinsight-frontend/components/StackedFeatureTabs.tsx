"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import {
  AnimatePresence,
  motion,
  useReducedMotion,
  type Variants,
} from "framer-motion";
import type { Service } from "@/lib/api";
import { CatalogViewTracker } from "@/components/catalog-view-tracker";

type FeatureIcon = "systems" | "intelligence" | "automation" | "security" | "data";
type PreviewType = "architecture" | "insight" | "workflow" | "shield" | "signals";

type FeatureTheme = {
  icon: FeatureIcon;
  badge: string;
  gradient: string;
  badgeColor: string;
  previewType: PreviewType;
  previewLabel: string;
  previewTitle: string;
  previewSummary: string;
  previewSteps: readonly string[];
  metrics: readonly { label: string; value: string }[];
};

type StackedFeatureTabsProps = {
  services: Service[];
};

const featureThemes: readonly FeatureTheme[] = [
  {
    icon: "systems",
    badge: "Digital systems",
    gradient: "from-[#123C32] via-[#1D5A46] to-[#2D8061]",
    badgeColor: "bg-[#D9F3E4] text-[#15543C]",
    previewType: "architecture",
    previewLabel: "SYSTEM BLUEPRINT",
    previewTitle: "Built around your operation",
    previewSummary: "A connected foundation, ready to grow.",
    previewSteps: ["People", "Platform", "Progress"],
    metrics: [
      { label: "DESIGNED FOR", value: "Your workflow" },
      { label: "BUILT TO", value: "Scale with you" },
    ],
  },
  {
    icon: "intelligence",
    badge: "AI & research",
    gradient: "from-[#16345C] via-[#244B79] to-[#3975A6]",
    badgeColor: "bg-[#DCEBFA] text-[#244C79]",
    previewType: "insight",
    previewLabel: "INTELLIGENCE BRIEF",
    previewTitle: "From information to action",
    previewSummary: "Useful signals, clear next steps.",
    previewSteps: ["Understand", "Explore", "Apply"],
    metrics: [
      { label: "INPUT", value: "Real-world data" },
      { label: "OUTPUT", value: "Clear decisions" },
    ],
  },
  {
    icon: "automation",
    badge: "Automation",
    gradient: "from-[#074A59] via-[#087078] to-[#17A18C]",
    badgeColor: "bg-[#D9F5ED] text-[#07665C]",
    previewType: "workflow",
    previewLabel: "CONNECTED WORKFLOW",
    previewTitle: "Let the busywork run itself",
    previewSummary: "The right steps, connected end to end.",
    previewSteps: ["Trigger", "Automate", "Deliver"],
    metrics: [
      { label: "REPETITIVE TASKS", value: "Connected" },
      { label: "TEAM TIME", value: "Given back" },
    ],
  },
  {
    icon: "security",
    badge: "Secure by design",
    gradient: "from-[#37324F] via-[#514A70] to-[#766A91]",
    badgeColor: "bg-[#ECE8F7] text-[#554A7B]",
    previewType: "shield",
    previewLabel: "TRUST & RESILIENCE",
    previewTitle: "Protection in the design",
    previewSummary: "Safer systems, considered from day one.",
    previewSteps: ["Assess", "Strengthen", "Monitor"],
    metrics: [
      { label: "RISK", value: "Understood" },
      { label: "CONTROLS", value: "Built in" },
    ],
  },
  {
    icon: "data",
    badge: "Data & learning",
    gradient: "from-[#174C5A] via-[#176C78] to-[#268B91]",
    badgeColor: "bg-[#DDF3F2] text-[#17636B]",
    previewType: "signals",
    previewLabel: "DECISION SIGNALS",
    previewTitle: "See what matters next",
    previewSummary: "Turn complex information into direction.",
    previewSteps: ["Collect", "Connect", "Learn"],
    metrics: [
      { label: "YOUR DATA", value: "In context" },
      { label: "YOUR NEXT STEP", value: "Made clearer" },
    ],
  },
];

const spring = { type: "spring", stiffness: 300, damping: 30 } as const;

const contentVariants: Variants = {
  hidden: { opacity: 0, height: 0, y: 12 },
  visible: {
    opacity: 1,
    height: "auto",
    y: 0,
    transition: { opacity: { duration: 0.2 }, height: spring, y: spring },
  },
  exit: {
    opacity: 0,
    height: 0,
    y: -8,
    transition: { opacity: { duration: 0.15 }, height: spring, y: spring },
  },
};

function FeatureGlyph({ icon, size = 21 }: { icon: FeatureIcon; size?: number }) {
  const drawings: Record<FeatureIcon, React.ReactNode> = {
    systems: (
      <>
        <rect x="3.5" y="4" width="17" height="6" rx="1.5" />
        <rect x="3.5" y="14" width="7" height="6" rx="1.5" />
        <rect x="13.5" y="14" width="7" height="6" rx="1.5" />
        <path d="M12 10v2m-5 2v-2h10v2" />
      </>
    ),
    intelligence: (
      <>
        <path d="M12 4a3 3 0 0 0-5.8-1A3.5 3.5 0 0 0 4 9.5a3.5 3.5 0 0 0 2 6.4A3 3 0 0 0 12 18V4Z" />
        <path d="M12 4a3 3 0 0 1 5.8-1A3.5 3.5 0 0 1 20 9.5a3.5 3.5 0 0 1-2 6.4A3 3 0 0 1 12 18m-4-9h.01M7 13h.01m9-4h.01m1 4h.01M12 8v.01" />
      </>
    ),
    automation: (
      <>
        <rect x="3" y="4" width="7" height="6" rx="1.5" />
        <rect x="14" y="14" width="7" height="6" rx="1.5" />
        <path d="M10 7h3a2 2 0 0 1 2 2v5m-1 3h-3a2 2 0 0 1-2-2v-5" />
        <path d="m13 12 2 2 2-2" />
      </>
    ),
    security: (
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
      {drawings[icon]}
    </svg>
  );
}

function FeaturePreview({
  feature,
  theme,
}: {
  feature: Service;
  theme: FeatureTheme;
}) {
  return (
    <div className="homepage-feature-preview relative mx-auto w-full max-w-[440px] rotate-[1deg] rounded-[1.4rem] border border-white/60 bg-white p-3.5 text-[#172321] shadow-[0_24px_70px_rgba(4,24,35,.24)] sm:p-5">
      <div className="flex items-center gap-2 border-b border-[#edf0ec] pb-3">
        <span className="grid size-8 place-items-center rounded-xl bg-[#e6f1e8] text-[#245944]">
          <FeatureGlyph icon={theme.icon} size={16} />
        </span>
        <div className="min-w-0 flex-1">
          <span className="block truncate text-[9px] font-semibold uppercase tracking-[.13em] text-[#798780]">
            {theme.previewLabel}
          </span>
          <span className="block truncate text-xs font-bold">{feature.domain}</span>
        </div>
        <span className="rounded-full bg-[#f0f5f0] px-2.5 py-1 text-[9px] font-semibold text-[#547060]">
          ACTIVE
        </span>
      </div>

      <div className="px-1 pt-4 sm:px-2 sm:pt-5">
        <p className="m-0 text-[9px] font-semibold uppercase tracking-[.12em] text-[#8a9690]">
          {theme.badge}
        </p>
        <h3 className="mb-1 mt-1.5 text-lg font-extrabold leading-tight tracking-[-.04em] sm:text-[22px]">
          {theme.previewTitle}
        </h3>
        <p className="m-0 text-[10px] leading-relaxed text-[#74817b] sm:text-[11px]">
          {theme.previewSummary}
        </p>

        <div className="my-4 flex items-center justify-between gap-1.5 sm:my-5 sm:gap-2">
          {theme.previewSteps.map((step, index) => (
            <div className="flex min-w-0 flex-1 items-center gap-1.5 sm:gap-2" key={step}>
              <span
                className={`grid size-7 shrink-0 place-items-center rounded-lg text-[9px] font-bold sm:size-8 ${
                  index === 1
                    ? "bg-[#174c3c] text-white"
                    : "bg-[#eef4ef] text-[#3d6652]"
                }`}
              >
                0{index + 1}
              </span>
              <span className="truncate text-[8px] font-semibold text-[#56645c] sm:text-[9px]">
                {step}
              </span>
              {index < theme.previewSteps.length - 1 && (
                <span className="ml-auto h-px min-w-1 flex-1 bg-[#dbe5dc]" />
              )}
            </div>
          ))}
        </div>

        <div className="grid grid-cols-2 gap-2">
          {theme.metrics.map((metric, index) => (
            <div
              className={`rounded-xl p-2.5 sm:p-3 ${
                index === 0 ? "bg-[#f3f6f2]" : "bg-[#f7f4ec]"
              }`}
              key={metric.label}
            >
              <span className="block text-[8px] font-semibold tracking-[.08em] text-[#88938c]">
                {metric.label}
              </span>
              <span className="mt-1 block truncate text-[10px] font-extrabold text-[#35463d] sm:text-xs">
                {metric.value}
              </span>
            </div>
          ))}
        </div>
      </div>
      <div
        className={`absolute -right-2 -top-2 grid size-9 place-items-center rounded-xl shadow-lg sm:-right-3 sm:-top-3 sm:size-11 ${theme.badgeColor}`}
      >
        <FeatureGlyph icon={theme.icon} size={20} />
      </div>
    </div>
  );
}

export function StackedFeatureTabs({ services }: StackedFeatureTabsProps) {
  const reducedMotion = useReducedMotion();
  const tabRefs = useRef<Array<HTMLButtonElement | null>>([]);
  const featuredServices = services.slice(0, featureThemes.length);
  const [activeIndex, setActiveIndex] = useState(featureThemes.length - 1);
  const [desktopLayout, setDesktopLayout] = useState(false);
  const safeActiveIndex = Math.min(activeIndex, featuredServices.length - 1);
  const activeService = featuredServices[safeActiveIndex];

  useEffect(() => {
    const breakpoint = window.matchMedia("(min-width: 768px)");
    const updateLayout = () => setDesktopLayout(breakpoint.matches);
    updateLayout();
    breakpoint.addEventListener("change", updateLayout);
    return () => breakpoint.removeEventListener("change", updateLayout);
  }, []);

  const stackOrder = useMemo(() => {
    if (!activeService) return [];
    return [
      ...featuredServices
        .slice(0, safeActiveIndex)
        .map((service, index) => ({ service, index: index }))
        .reverse(),
      { service: activeService, index: safeActiveIndex },
      ...featuredServices
        .slice(safeActiveIndex + 1)
        .map((service, index) => ({
          service,
          index: safeActiveIndex + 1 + index,
        })),
    ];
  }, [activeService, featuredServices, safeActiveIndex]);

  if (!featuredServices.length) return null;

  function activateTab(index: number) {
    setActiveIndex(index);
    tabRefs.current[index]?.focus();
  }

  function onTabKeyDown(
    event: React.KeyboardEvent<HTMLButtonElement>,
    index: number,
  ) {
    const lastIndex = featuredServices.length - 1;
    let nextIndex: number | null = null;
    if (event.key === "ArrowRight" || event.key === "ArrowDown") {
      nextIndex = index === lastIndex ? 0 : index + 1;
    } else if (event.key === "ArrowLeft" || event.key === "ArrowUp") {
      nextIndex = index === 0 ? lastIndex : index - 1;
    } else if (event.key === "Home") {
      nextIndex = 0;
    } else if (event.key === "End") {
      nextIndex = lastIndex;
    }

    if (nextIndex !== null) {
      event.preventDefault();
      activateTab(nextIndex);
    }
  }

  return (
    <div className="grid items-start gap-5 md:grid-cols-[210px_minmax(0,1fr)] md:gap-7 lg:grid-cols-[225px_minmax(0,1fr)] lg:gap-10">
      <div
        className="homepage-feature-tabs flex min-w-0 snap-x gap-2 overflow-x-auto pb-2 md:flex-col md:gap-2 md:overflow-visible md:pb-0"
        role="tablist"
        aria-label="What we do"
        aria-orientation={desktopLayout ? "vertical" : "horizontal"}
      >
        {featuredServices.map((service, index) => {
          const theme = featureThemes[index];
          const isActive = index === safeActiveIndex;
          return (
            <button
              aria-controls="what-we-do-panel"
              aria-selected={isActive}
              className={`flex min-h-11 shrink-0 snap-start items-center gap-2.5 rounded-full border border-transparent px-3 py-2 text-left text-[11px] font-semibold transition-colors md:w-full md:px-3.5 md:text-xs ${
                isActive
                  ? "bg-white text-[#123c32] shadow-[0_8px_24px_rgba(21,62,47,.11)]"
                  : "text-[#123c32]/80 hover:border-white/70 hover:bg-white/50"
              }`}
              id={`what-we-do-tab-${index}`}
              key={service.slug}
              onClick={() => setActiveIndex(index)}
              onKeyDown={(event) => onTabKeyDown(event, index)}
              ref={(element) => {
                tabRefs.current[index] = element;
              }}
              role="tab"
              tabIndex={isActive ? 0 : -1}
              type="button"
            >
              <span
                className={`homepage-feature-icon grid size-8 shrink-0 place-items-center rounded-full bg-gradient-to-br text-white shadow-sm ${theme.gradient}`}
              >
                <FeatureGlyph icon={theme.icon} size={16} />
              </span>
              <span className="max-w-40 truncate">{service.title}</span>
            </button>
          );
        })}
      </div>

      <div
        aria-labelledby={`what-we-do-tab-${safeActiveIndex}`}
        className="min-w-0"
        id="what-we-do-panel"
        role="tabpanel"
        tabIndex={0}
      >
        <div className="homepage-feature-stack flex min-w-0 flex-col items-center">
          {stackOrder.map(({ service, index }, position) => {
            const isActive = index === safeActiveIndex;
            const theme = featureThemes[index];
            const distance = Math.abs(index - safeActiveIndex);
            const width = isActive ? "100%" : `${Math.max(80, 100 - distance * 5)}%`;
            const mobileOffset = isActive
              ? 0
              : (distance % 2 === 1 ? -1 : 1) * (22 + distance * 8);

            return (
              <motion.article
                animate={{
                  opacity: 1,
                  y: desktopLayout ? 0 : mobileOffset,
                  scale: desktopLayout || isActive ? 1 : 1 - distance * 0.02,
                }}
                aria-hidden={desktopLayout ? undefined : !isActive}
                className={`homepage-feature-card relative w-full overflow-hidden rounded-[1.45rem] border border-white/20 bg-gradient-to-br ${theme.gradient} ${
                  position > 0 ? "-mt-4 sm:-mt-5" : ""
                }`}
                initial={reducedMotion ? false : { opacity: 0, y: 12 }}
                key={service.slug}
                layout="position"
                style={{
                  width: desktopLayout ? width : "100%",
                  zIndex: desktopLayout
                    ? position + 1
                    : isActive
                      ? featuredServices.length + 10
                      : featuredServices.length - distance,
                  transition: reducedMotion ? "none" : "width 360ms ease",
                }}
                transition={reducedMotion ? { duration: 0 } : spring}
              >
                <CatalogViewTracker
                  entityType="ServiceOffering"
                  entityId={service.id}
                  eventType="SERVICE_VIEW"
                />
                <AnimatePresence initial={false} mode="wait">
                  {isActive ? (
                    <motion.div
                      animate="visible"
                      className="homepage-feature-content grid min-h-[370px] items-center gap-7 p-5 text-white sm:min-h-[400px] sm:p-8 md:min-h-[430px] md:grid-cols-[1fr_.95fr] md:gap-8 md:p-10 lg:p-12"
                      exit="exit"
                      id={`what-we-do-content-${index}`}
                      initial="hidden"
                      key="active"
                      role="group"
                      transition={reducedMotion ? { duration: 0 } : spring}
                      variants={contentVariants}
                    >
                    <motion.div
                      className="relative z-10 flex min-w-0 flex-col items-start"
                      variants={contentVariants}
                    >
                      <span className="homepage-feature-domain mb-4 inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/10 px-3 py-1.5 text-[9px] font-semibold uppercase tracking-[.13em] text-white/85">
                        <FeatureGlyph icon={theme.icon} size={15} />
                        {service.domain}
                      </span>
                      <span className="homepage-feature-badge text-[9px] font-semibold uppercase tracking-[.16em] text-white/65">
                        {theme.badge}
                      </span>
                      <h3 className="mb-0 mt-2 max-w-xl text-[clamp(1.75rem,4vw,3.35rem)] font-extrabold leading-[1.03] tracking-[-.055em]">
                        {service.title}
                      </h3>
                      <p className="mb-0 mt-4 max-w-xl text-sm leading-relaxed text-white/80 sm:text-[15px]">
                        {service.shortSummary}
                      </p>
                      {service.deliverables.length > 0 && (
                        <div className="mt-5 flex flex-wrap gap-2">
                          {service.deliverables.slice(0, 3).map((deliverable) => (
                            <span
                              className="homepage-feature-deliverable rounded-full border border-white/20 bg-black/10 px-3 py-1.5 text-[9px] font-medium text-white/85 sm:text-[10px]"
                              key={deliverable}
                            >
                              {deliverable}
                            </span>
                          ))}
                        </div>
                      )}
                      <a
                        className="homepage-feature-action mt-7 inline-flex min-h-11 items-center gap-2 rounded-full bg-white px-5 py-2.5 text-xs font-bold text-[#153e31] shadow-lg transition-transform hover:-translate-y-0.5 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-3 focus-visible:outline-white"
                        href="#configure"
                      >
                        Explore {service.title}
                        <span aria-hidden="true">↗</span>
                      </a>
                    </motion.div>

                    <motion.div
                      className="relative z-10 w-full py-3 md:py-0"
                      initial={reducedMotion ? false : { opacity: 0, scale: 0.97 }}
                      animate={{ opacity: 1, scale: 1 }}
                      transition={
                        reducedMotion
                          ? { duration: 0 }
                          : { ...spring, delay: 0.08 }
                      }
                    >
                      <FeaturePreview feature={service} theme={theme} />
                      <p className="homepage-feature-evidence mb-0 mt-4 text-center text-[9px] font-medium uppercase tracking-[.15em] text-white/65">
                        {service.evidenceLevel.replaceAll("_", " ")}
                      </p>
                    </motion.div>
                    </motion.div>
                  ) : (
                    <motion.button
                      aria-label={`Show ${service.title}: ${service.shortSummary}`}
                      className="homepage-feature-card-toggle flex min-h-[112px] w-full flex-col items-stretch justify-center gap-2.5 px-5 py-4 text-left text-white sm:px-6"
                      exit={{ opacity: 0, height: 0 }}
                      key="collapsed"
                      onClick={() => setActiveIndex(index)}
                      tabIndex={-1}
                      type="button"
                    >
                      <span className="flex min-w-0 items-center justify-between gap-3">
                        <span className="min-w-0 truncate text-sm font-bold text-white sm:text-base">
                          {service.title}
                        </span>
                        <span
                          className={`homepage-feature-icon grid size-9 shrink-0 place-items-center rounded-full ${theme.badgeColor}`}
                        >
                          <FeatureGlyph icon={theme.icon} size={17} />
                        </span>
                      </span>
                      <span className="homepage-feature-card-summary line-clamp-2 block text-xs leading-relaxed text-white/75">
                        {service.shortSummary}
                      </span>
                    </motion.button>
                  )}
                </AnimatePresence>
              </motion.article>
            );
          })}
        </div>
        <div
          aria-label="Navigate capabilities"
          className="homepage-feature-mobile-controls"
          role="group"
        >
          <button
            aria-label="Previous capability"
            onClick={() =>
              setActiveIndex((current) =>
                current === 0 ? featuredServices.length - 1 : current - 1,
              )
            }
            type="button"
          >
            <span aria-hidden="true">←</span> Previous
          </button>
          <span aria-live="polite">
            {safeActiveIndex + 1} / {featuredServices.length}
          </span>
          <button
            aria-label="Next capability"
            onClick={() =>
              setActiveIndex((current) =>
                current === featuredServices.length - 1 ? 0 : current + 1,
              )
            }
            type="button"
          >
            Next <span aria-hidden="true">→</span>
          </button>
        </div>
        <p className="homepage-feature-hint mb-0 mt-4 px-1 text-center text-[9px] font-medium uppercase tracking-[.13em] text-[#587167] md:text-right">
          Select a capability to explore it
        </p>
      </div>
    </div>
  );
}
