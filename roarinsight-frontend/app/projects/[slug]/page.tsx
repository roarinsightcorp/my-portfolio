import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";

import { Badge } from "@/components/ui/Badge";
import { Card } from "@/components/ui/Card";
import { getProject } from "@/lib/projects";

type Props = {
  params: {
    slug: string;
  };
};

export async function generateMetadata({ params }: Props) {
  const project = getProject(params.slug);

  if (!project) {
    return {
      title: "Project Not Found",
    };
  }

  return {
    title: project.title,
    description: project.summary,
  };
}

export default function ProjectPage({ params }: Props) {
  const project = getProject(params.slug);

  if (!project) {
    notFound();
  }

  return (
    <section className="px-5 py-20 md:px-8">
      <div className="mx-auto max-w-6xl">

        {/* HERO */}

        <div className="mb-16">

          <div className="flex flex-wrap gap-3">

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

          <h1 className="mt-6 text-5xl font-bold text-white">
            {project.title}
          </h1>

          <p className="mt-6 max-w-3xl text-lg leading-8 text-steel">
            {project.summary}
          </p>

          <div className="mt-8 flex flex-wrap gap-4">

            {project.github && (
              <Link
                href={project.github}
                target="_blank"
                className="rounded-lg bg-cyan px-6 py-3 font-semibold text-navy transition hover:opacity-90"
              >
                GitHub
              </Link>
            )}

            {project.demo && (
              <Link
                href={project.demo}
                target="_blank"
                className="rounded-lg border border-cyan px-6 py-3 font-semibold text-cyan transition hover:bg-cyan hover:text-navy"
              >
                Live Demo
              </Link>
            )}

          </div>

        </div>

        {/* PROBLEM */}

        <Card className="mb-8">

          <h2 className="text-3xl font-bold text-white">
            Problem
          </h2>

          <p className="mt-5 leading-8 text-steel">
            {project.problem}
          </p>

        </Card>

        {/* SOLUTION */}

        <Card className="mb-8">

          <h2 className="text-3xl font-bold text-white">
            Solution
          </h2>

          <p className="mt-5 leading-8 text-steel">
            {project.solution}
          </p>

        </Card>

        {/* ARCHITECTURE */}

        <Card className="mb-8">
            <h2 className="mb-8 text-3xl font-bold text-white">
                Architecture
            </h2>

            <p className="leading-8 text-steel">
                {project.architecture}
            </p>
        </Card>

        {/* SCREENSHOTS */}

        {project.screenshots.length > 0 && (

          <Card className="mb-8">

            <h2 className="mb-8 text-3xl font-bold text-white">
              Screenshots
            </h2>

            <div className="grid gap-6 md:grid-cols-2">

              {project.screenshots.map((image) => (

                <Image
                  key={image}
                  src={image}
                  alt={project.title}
                  width={1200}
                  height={700}
                  className="rounded-lg border border-white/10"
                />

              ))}

            </div>

          </Card>

        )}

        {/* TECH STACK */}

        <Card className="mb-8">

          <h2 className="mb-6 text-3xl font-bold text-white">
            Tech Stack
          </h2>

          <div className="flex flex-wrap gap-3">

            {project.stack.map((tech) => (

              <Badge key={tech}>
                {tech}
              </Badge>

            ))}

          </div>

        </Card>

        {/* LESSONS */}

        <Card className="mb-8">

          <h2 className="mb-6 text-3xl font-bold text-white">
            Lessons Learned
          </h2>

          <ul className="space-y-4">

            {project.lessonsLearned.map((lesson) => (

              <li
                key={lesson}
                className="text-steel"
              >
                • {lesson}
              </li>

            ))}

          </ul>

        </Card>

        {/* FUTURE */}

        <Card>

          <h2 className="mb-6 text-3xl font-bold text-white">
            Future Work
          </h2>

          <ul className="space-y-4">

            {project.futureWork.map((item) => (

              <li
                key={item}
                className="text-steel"
              >
                • {item}
              </li>

            ))}

          </ul>

        </Card>

      </div>
    </section>
  );
}