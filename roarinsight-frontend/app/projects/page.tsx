import Link from "next/link";

import { Badge } from "@/components/ui/Badge";
import { Card } from "@/components/ui/Card";
import { SectionHeader } from "@/components/ui/SectionHeader";
import {
  getCategories,
  getProjects,
} from "@/lib/projects";

export const metadata = {
  title: "Projects",
};

const categoryInfo: Record<
  string,
  {
    icon: string;
    description: string;
    technologies: string[];
  }
> = {
  AI: {
    icon: "🤖",
    description:
      "Artificial Intelligence, Machine Learning and Generative AI solutions.",
    technologies: ["Python", "LLMs", "TensorFlow"],
  },

  Cybersecurity: {
    icon: "🛡️",
    description:
      "Security research, defensive engineering and cyber awareness projects.",
    technologies: ["Networking", "OWASP", "Linux"],
  },

  Education: {
    icon: "📚",
    description:
      "Learning platforms, digital classrooms and educational technology.",
    technologies: ["Next.js", "TypeScript", "MDX"],
  },

  Robotics: {
    icon: "🦾",
    description:
      "Embedded systems, automation and robotics experimentation.",
    technologies: ["Arduino", "Python", "IoT"],
  },

  "Web/API": {
    icon: "🌐",
    description:
      "Modern backend systems, APIs and scalable web applications.",
    technologies: ["REST", "PostgreSQL", "TypeScript"],
  },
};

export default function ProjectsPage() {
  const categories = getCategories();
  const projects = getProjects();

  const featuredProjects = projects.filter(
    (project) => project.featured
  ).length;

  return (
    <section className="px-5 py-20 md:px-8">
      <div className="mx-auto max-w-7xl">

        <SectionHeader
          eyebrow="Portfolio"
          title="Explore My Technical Portfolio"
          description="Browse detailed engineering case studies documenting the complete lifecycle of each project—from problem definition and solution design to architecture, implementation, outcomes, and future improvements."
        />

        {/* Portfolio Statistics */}

        <div className="mb-16 grid gap-6 md:grid-cols-3">

          <Card className="text-center">

            <p className="text-5xl font-bold text-cyan">
              {projects.length}
            </p>

            <p className="mt-3 text-steel">
              Total Projects
            </p>

          </Card>

          <Card className="text-center">

            <p className="text-5xl font-bold text-cyan">
              {categories.length}
            </p>

            <p className="mt-3 text-steel">
              Technical Domains
            </p>

          </Card>

          <Card className="text-center">

            <p className="text-5xl font-bold text-cyan">
              {featuredProjects}
            </p>

            <p className="mt-3 text-steel">
              Featured Projects
            </p>

          </Card>

        </div>

        {/* Categories */}

        <div className="grid gap-8 sm:grid-cols-2 lg:grid-cols-3">

          {categories.map((category) => {
            const info = categoryInfo[category.name];

            return (
              <Link
                key={category.slug}
                href={`/projects/category/${category.slug}`}
                className="group"
              >
                <Card className="flex h-full flex-col transition-all duration-300 hover:-translate-y-2 hover:border-cyan/40">

                  <div className="flex items-center justify-between">

                    <span className="text-4xl">
                      {info?.icon ?? "📁"}
                    </span>

                    <Badge>
                      {category.count}
                    </Badge>

                  </div>

                  <h2 className="mt-6 text-2xl font-bold text-white">
                    {category.name}
                  </h2>

                  <p className="mt-4 leading-7 text-steel">
                    {info?.description}
                  </p>

                  <div className="mt-6 flex flex-wrap gap-2">

                    {info?.technologies.map((tech) => (
                      <Badge key={tech}>
                        {tech}
                      </Badge>
                    ))}

                  </div>

                  <div className="mt-auto pt-8 flex items-center font-semibold text-cyan">

                    Explore Case Studies

                    <span className="ml-2 transition-transform duration-300 group-hover:translate-x-2">
                      →
                    </span>

                  </div>

                </Card>
              </Link>
            );
          })}

        </div>

      </div>
    </section>
  );
}