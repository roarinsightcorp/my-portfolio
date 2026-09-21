import { ArrowRight, BookOpen, BriefcaseBusiness } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Badge } from "@/components/ui/Badge";
import { siteConfig } from "@/lib/site";

export function Hero() {
  return (
    <section className="mx-auto grid min-h-[calc(100vh-9rem)] max-w-7xl items-center gap-12 px-5 py-16 md:grid-cols-[1.05fr_0.95fr] md:px-8">
      <div>
        <Badge tone="cyan">
          Building Intelligent Systems for Real Problems
        </Badge>
        <h1 className="mt-6 max-w-4xl text-balance text-5xl font-black leading-tight text-white md:text-7xl">
          RoarInsight
        </h1>
        <p className="mt-6 max-w-2xl text-xl leading-8 text-mist">{siteConfig.tagline}</p>
        <p className="mt-4 text-sm font-semibold uppercase tracking-[0.18em] text-steel">
          {siteConfig.role}
        </p>
        <div className="mt-8 flex flex-col gap-3 sm:flex-row">
          <Button href="/projects" icon={ArrowRight}>
            View Projects
          </Button>
          <Button href="/teaching" icon={BookOpen} variant="secondary">
            Read Articles
          </Button>
          <Button href="/contact" icon={BriefcaseBusiness} variant="secondary">
            Work With Me
          </Button>
        </div>
      </div>
      <div className="surface rounded-lg p-6">
        <div className="grid gap-4">
          {[
            ["AI Systems", "Useful assistants, automation, and applied intelligence."],
            ["Security Thinking", "Practical defensive habits for builders and teams."],
            ["Teaching", "Clear technical explanations for learners and professionals."],
            ["Product Engineering", "Web, API, and platform foundations that scale."],
          ].map(([title, text]) => (
            <div className="rounded-md border border-steel/15 bg-navy/60 p-5" key={title}>
              <h2 className="text-base font-bold text-white">{title}</h2>
              <p className="mt-2 text-sm leading-6 text-steel">{text}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
