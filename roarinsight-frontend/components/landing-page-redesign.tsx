"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { AuditInquiryModal } from "@/components/audit-inquiry";
import { apiRequest, CompanyProfile, Project } from "@/lib/api";

type HomeData = {
  company: CompanyProfile;
  projects: Project[];
};

const problems = [
  {
    number: "01",
    eyebrow: "WORKFLOW AUTOMATION",
    title: "Too much work is still done by hand.",
    detail: "Connect routine tasks and give your team more time for the work that needs people.",
    slug: "workflow-automation",
    visual: "home-problem-automation",
    icon: "↗",
  },
  {
    number: "02",
    eyebrow: "CUSTOM SOFTWARE",
    title: "Your tools don’t work well together.",
    detail: "Bring customer, sales and operations workflows into a system built around your business.",
    slug: "custom-software-development",
    visual: "home-problem-systems",
    icon: "⌘",
  },
  {
    number: "03",
    eyebrow: "AI & DATA",
    title: "Important information is hard to use.",
    detail: "Turn scattered records into clearer reporting, search and practical AI tools.",
    slug: "ai-machine-learning",
    visual: "home-problem-data",
    icon: "◒",
  },
  {
    number: "04",
    eyebrow: "CYBERSECURITY",
    title: "You need a clearer view of risk.",
    detail: "Review your systems, identify gaps and plan security improvements that fit your operation.",
    slug: "cybersecurity-detection-protection",
    visual: "home-problem-security",
    icon: "◈",
  },
];

export function LandingPageRedesign() {
  const [data, setData] = useState<HomeData | null>(null);
  const [auditOpen, setAuditOpen] = useState(false);

  useEffect(() => {
    let active = true;
    void Promise.all([
      apiRequest<CompanyProfile>("/content/company"),
      apiRequest<Project[]>("/content/projects").catch(() => [] as Project[]),
    ]).then(([company, projects]) => {
      if (active) setData({ company, projects: Array.isArray(projects) ? projects : [] });
    }).catch(() => {
      if (active) setData(null);
    });
    return () => { active = false; };
  }, []);

  const projectCards = useMemo(
    () => (data?.projects ?? []).filter((project) => project.evidenceLevel === "VERIFIED").slice(0, 2),
    [data],
  );
  const email = data?.company.email || "info@roarinsightcorp.com";
  const phone = data?.company.phone || "+234 813 058 5824";

  return (
    <main className="home-redesign">
      <section className="home-hero" aria-labelledby="home-title">
        <div className="home-hero-inner">
          <div className="home-hero-copy">
            <p className="home-kicker"><span /> SOFTWARE · AI · AUTOMATION · SECURITY</p>
            <h1 id="home-title">Cut the busywork.<br /><em>Connect what matters.</em></h1>
            <p className="home-hero-lede">Practical technology for the problems slowing your business down. Start with one bottleneck; shape the solution around your team.</p>
            <div className="home-hero-actions">
              <Link
                className="home-button home-button-lime"
                href="/configurator"
                onClick={() => {
                  try { sessionStorage.setItem("ri_configurator_entry", String(Date.now())); } catch { /* the configurator route will redirect if session storage is unavailable */ }
                }}
              >
                Find your solution <span aria-hidden="true">↗</span>
              </Link>
              <button className="home-button home-button-outline" type="button" onClick={() => setAuditOpen(true)}>Book a 15-minute audit</button>
            </div>
            <p className="home-hero-note">Clear scope. Practical builds. A handover your team can use.</p>
          </div>
          <div className="home-hero-visual" aria-label="A business workflow connecting people, information and software">
            <div className="home-visual-orbit home-visual-orbit-one" />
            <div className="home-visual-orbit home-visual-orbit-two" />
            <div className="home-visual-grid" />
            <div className="home-visual-title"><span>ROARINSIGHT / SYSTEMS LAB</span><span className="home-visual-live"><i /> CONNECTED</span></div>
            <svg className="home-visual-lines" viewBox="0 0 620 430" fill="none" aria-hidden="true">
              <path d="M85 210h120m0 0 90-116m-90 116 98 120m-98-120h148m0 0 86-92m-86 92 96 98" />
              <circle cx="85" cy="210" r="8" /><circle cx="205" cy="210" r="8" /><circle cx="295" cy="94" r="8" />
              <circle cx="303" cy="330" r="8" /><circle cx="451" cy="210" r="9" /><circle cx="537" cy="118" r="7" /><circle cx="547" cy="308" r="7" />
            </svg>
            <div className="home-visual-core"><span className="home-core-mark">R</span><strong>Business<br />workflow</strong><small>Built around your work</small></div>
            <div className="home-visual-chip home-chip-a"><span className="home-chip-icon">↗</span><span><strong>Less repetition</strong><small>Connected workflows</small></span></div>
            <div className="home-visual-chip home-chip-b"><span className="home-chip-icon">◒</span><span><strong>Clearer signals</strong><small>Useful data, in context</small></span></div>
            <div className="home-visual-side-label">UNDERSTAND <b>→</b> SHAPE <b>→</b> BUILD</div>
          </div>
        </div>
        <div className="home-hero-bottom"><span>BUILT FOR REAL BUSINESS BOTTLENECKS</span><span>LAGOS, NIGERIA · WORKING EVERYWHERE</span></div>
      </section>

      <section className="home-problems" id="problems" aria-labelledby="home-problems-title">
        <div className="home-section-head">
          <div><p className="home-section-kicker">START WITH THE PROBLEM</p><h2 id="home-problems-title">What’s slowing you down?</h2></div>
          <p>Pick the challenge that feels familiar. We’ll show you a practical place to start.</p>
        </div>
        <div className="home-problem-grid">
          {problems.map((problem) => {
            const href = `/services/${encodeURIComponent(problem.slug)}`;
            return (
              <Link className={`home-problem-card ${problem.visual}`} href={href} key={problem.number}>
                <span className="home-problem-number">{problem.number}</span>
                <span className="home-problem-art" aria-hidden="true"><span>{problem.icon}</span><i /><b /><em /></span>
                <span className="home-problem-copy"><span className="home-problem-kicker">{problem.eyebrow}</span><strong>{problem.title}</strong><span className="home-problem-detail">{problem.detail}</span><span className="home-card-link">Explore this solution <b aria-hidden="true">↗</b></span></span>
              </Link>
            );
          })}
        </div>
        <div className="home-all-solutions"><span>Need a different kind of help?</span><Link href="/services">See all technology services <b aria-hidden="true">↗</b></Link></div>
      </section>

      {projectCards.length > 0 && (
        <section className="home-work" id="projects" aria-labelledby="home-work-title">
          <div className="home-section-head home-work-head">
            <div><p className="home-section-kicker">SELECTED PROJECTS</p><h2 id="home-work-title">See how the work takes shape.</h2></div>
            <a href="#projects" className="home-all-link">Browse project summaries <b aria-hidden="true">↗</b></a>
          </div>
          <div className="home-project-grid">
            {projectCards.map((project, index) => (
              <Link href={`/projects/${encodeURIComponent(project.slug)}`} className={`home-project-card home-project-${index + 1}`} key={project.slug}>
                <span className="home-project-visual" aria-hidden="true"><span className="home-project-window"><i /><i /><i /><b>{index === 0 ? "Signal → action" : "Information → insight"}</b><em>{index === 0 ? "01 / 04" : "02 / 04"}</em></span><span className="home-project-glow" /></span>
                <span className="home-project-meta">VERIFIED WORK <b>{project.category}</b></span>
                <strong>{project.title}</strong>
                <span className="home-project-summary">{project.summary}</span>
                <span className="home-card-link">Read the short case summary <b aria-hidden="true">↗</b></span>
              </Link>
            ))}
          </div>
        </section>
      )}

      <section className="home-difference" aria-labelledby="home-difference-title">
        <div className="home-difference-title"><p className="home-section-kicker">HOW WE WORK</p><h2 id="home-difference-title">A fit for your work.<br /><em>Built with you.</em></h2></div>
        <div className="home-difference-list">
          <article><span>01</span><div><strong>Start with your bottleneck.</strong><p>We learn what’s happening before choosing a tool or writing code.</p></div></article>
          <article><span>02</span><div><strong>Make the trade-offs clear.</strong><p>We explain what a solution can do, what it can’t, and what it needs from your team.</p></div></article>
          <article><span>03</span><div><strong>Leave the team ready.</strong><p>Documentation, training and handover are part of a useful build.</p></div></article>
        </div>
      </section>

      <section className="home-academy" aria-labelledby="home-academy-title">
        <div className="home-academy-art" aria-hidden="true"><div className="home-academy-disc"><span>BUILD<br />SKILLS</span></div><i /><b /><em /></div>
        <div className="home-academy-copy"><p className="home-section-kicker">ROARINSIGHT FUTURE TECH ACADEMY</p><h2 id="home-academy-title">Learn by making.<br /><em>Grow real skills.</em></h2><p>Practical technology education in coding, AI, robotics and digital creativity.</p><Link href="/academy" className="home-light-link">Explore the Academy <b aria-hidden="true">↗</b></Link></div>
      </section>

      <section className="home-contact" aria-labelledby="home-contact-title">
        <p className="home-section-kicker">TAKE THE FIRST STEP</p>
        <h2 id="home-contact-title">Tell us where work gets stuck.</h2>
        <p>We’ll help you find a practical next step. No long brief needed.</p>
        <div className="home-contact-actions"><button className="home-button home-button-lime" type="button" onClick={() => setAuditOpen(true)}>Book a short audit <span aria-hidden="true">↗</span></button><Link href="/contact" className="home-contact-link">Send a message <b aria-hidden="true">↗</b></Link></div>
      </section>

      <footer className="home-footer">
        <div className="home-footer-top">
          <Link className="home-brand home-brand-footer" href="/">
            <Image src="/images/logo-square.png" alt="" width={44} height={44} />
            <span><strong>RoarInsight</strong><small>Technology that solves</small></span>
          </Link>
          <p>{data?.company.shortSummary || "We build technology, empower people and turn ideas into useful systems."}</p>
          <div className="home-footer-links"><Link href="/services">Services</Link><a href="#projects">Work</a><Link href="/academy">Academy</Link><Link href="/shop">Shop</Link><a href={`mailto:${email}`}>{email}</a><a href={`tel:${phone.replace(/[^\d+]/g, "")}`}>{phone}</a></div>
        </div>
        <div className="home-footer-bottom"><span>© {new Date().getFullYear()} RoarInsight Corp</span><Link href="/login">Account sign in</Link><Link href="/account">Your workspace</Link></div>
      </footer>

      <AuditInquiryModal open={auditOpen} onClose={() => setAuditOpen(false)} />
    </main>
  );
}
