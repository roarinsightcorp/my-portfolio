import { Badge } from "@/components/ui/Badge";
import { Card } from "@/components/ui/Card";
import { SectionHeader } from "@/components/ui/SectionHeader";
import { getProjects } from "@/lib/projects";

export const metadata = {
  title: "Projects",
};

export default function ProjectsPage() {
  const projects = getProjects();

  return (
    <section className="px-5 py-20 md:px-8">
      <div className="mx-auto max-w-7xl">
        <SectionHeader
          eyebrow="Projects"
          title="A categorized portfolio for technical work."
          description="Start with project directions, then evolve each one into deeper case studies with goals, stack, screenshots, lessons, and links."
        />
        <div className="grid gap-5 md:grid-cols-2">
          {projects.map((project) => (
            <Card key={project.title}>
              <div className="flex flex-wrap gap-2">
                <Badge>{project.category}</Badge>
                <Badge tone={project.status === "Published" ? "green" : "amber"}>{project.status}</Badge>
              </div>
              <h2 className="mt-5 text-2xl font-bold text-white">{project.title}</h2>
              <p className="mt-3 leading-7 text-steel">{project.summary}</p>
              <div className="mt-6 flex flex-wrap gap-2">
                {project.stack.map((item) => (
                  <span className="rounded-md bg-navy px-3 py-1.5 text-xs text-steel" key={item}>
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
