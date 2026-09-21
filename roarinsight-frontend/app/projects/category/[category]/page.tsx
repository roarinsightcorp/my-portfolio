import Link from "next/link";
import { notFound } from "next/navigation";

import { Badge } from "@/components/ui/Badge";
import { Card } from "@/components/ui/Card";
import { SectionHeader } from "@/components/ui/SectionHeader";
import {
  getCategories,
  getProjectsByCategory,
} from "@/lib/projects";

type Props = {
  params: {
    category: string;
  };
};

export async function generateMetadata({ params }: Props) {
  const category = getCategories().find(
    (cat) => cat.slug === params.category
  );

  if (!category) {
    return {
      title: "Category Not Found",
    };
  }

  return {
    title: `${category.name} Projects`,
    description: `Browse all ${category.name} projects.`,
  };
}

export default function CategoryPage({ params }: Props) {
  const category = getCategories().find(
    (cat) => cat.slug === params.category
  );

  if (!category) {
    notFound();
  }

  const projects = getProjectsByCategory(category.name);

  return (
    <section className="px-5 py-20 md:px-8">
      <div className="mx-auto max-w-7xl">

        <SectionHeader
          eyebrow="Category"
          title={`${category.name} Projects`}
          description={`Browse ${projects.length} ${
            projects.length === 1 ? "project" : "projects"
          } in the ${category.name} category.`}
        />

        <div className="grid gap-6 md:grid-cols-2">

          {projects.map((project) => (
            <Link
              key={project.slug}
              href={`/projects/${project.slug}`}
              className="group"
            >
              <Card className="h-full transition-all duration-300 hover:-translate-y-2 hover:border-cyan/40">

                <div className="flex flex-wrap gap-2">

                  <Badge>{project.category}</Badge>

                  <Badge
                    tone={
                      project.status === "Published"
                        ? "green"
                        : project.status === "In Progress"
                        ? "amber"
                        : "violet"
                    }
                  >
                    {project.status}
                  </Badge>

                </div>

                <h2 className="mt-5 text-2xl font-bold text-white">
                  {project.title}
                </h2>

                <p className="mt-4 leading-7 text-steel">
                  {project.summary}
                </p>

                <div className="mt-6 flex flex-wrap gap-2">
                  {project.stack.map((tech) => (
                    <Badge key={tech}>{tech}</Badge>
                  ))}
                </div>

                <div className="mt-8 flex items-center font-semibold text-cyan">
                  View Case Study
                  <span className="ml-2 transition-transform group-hover:translate-x-1">
                    →
                  </span>
                </div>

              </Card>
            </Link>
          ))}

        </div>

      </div>
    </section>
  );
}