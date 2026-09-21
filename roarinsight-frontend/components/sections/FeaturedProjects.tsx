import { getFeaturedProjects } from "@/lib/projects";
import { Badge } from "@/components/ui/Badge";
import { Card } from "@/components/ui/Card";
import { SectionHeader } from "@/components/ui/SectionHeader";

export function FeaturedProjects() {
  const projects = getFeaturedProjects();

  return (
    <section className="px-5 py-20 md:px-8">
      <div className="mx-auto max-w-7xl">
        <SectionHeader
          eyebrow="Portfolio"
          title="Featured project directions"
          description="These placeholders give the Phase 1 portfolio structure immediately, then you can replace them with finished case studies as the work matures."
        />
        <div className="grid gap-5 md:grid-cols-3">
          {projects.map((project) => (
            <Card key={project.title}>
              <div className="flex flex-wrap gap-2">
                <Badge>{project.category}</Badge>
                <Badge tone="green">{project.status}</Badge>
              </div>
              <h3 className="mt-5 text-xl font-bold text-white">{project.title}</h3>
              <p className="mt-3 text-sm leading-6 text-steel">{project.summary}</p>
              <div className="mt-5 flex flex-wrap gap-2">
                {project.stack.map((item) => (
                  <span className="rounded-md bg-navy px-2.5 py-1 text-xs text-steel" key={item}>
                    {item}
                  </span>
                ))}
              </div>
            </Card>
          ))}
        </div>
      </div>
    </section>
  );
}
