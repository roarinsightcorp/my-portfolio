/*import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { Badge } from "@/components/ui/Badge";
import { Card } from "@/components/ui/Card";
import { SectionHeader } from "@/components/ui/SectionHeader";
import { getArticles } from "@/lib/teaching";

export const metadata = {
  title: "Teaching",
};

export default function TeachingPage() {
  const articles = getArticles();

  return (
    <section className="px-5 py-20 md:px-8">
      <div className="mx-auto max-w-7xl">
        <SectionHeader
          eyebrow="Teaching"
          title="Educational content for builders and learners."
          description="This starts as a lightweight MDX-ready knowledge layer and can later grow into resources, tutorials, courses, or a full learning platform."
        />
        <div className="grid gap-5 md:grid-cols-2">
          {articles.map((article) => (
            <Card key={article.slug}>
              <div className="flex flex-wrap gap-2">
                <Badge>{article.category}</Badge>
                <Badge tone="violet">{article.readTime}</Badge>
              </div>
              <h2 className="mt-5 text-2xl font-bold text-white">{article.title}</h2>
              <p className="mt-3 leading-7 text-steel">{article.summary}</p>
              <Link
                className="mt-6 inline-flex items-center gap-2 text-sm font-semibold text-cyan transition hover:text-mist"
                href={`/teaching/${article.slug}`}
              >
                Read article
                <ArrowRight aria-hidden className="h-4 w-4" />
              </Link>
            </Card>
          ))}
        </div>
      </div>
    </section>
  );
}
*/

import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { Badge } from "@/components/ui/Badge";
import { Card } from "@/components/ui/Card";
import { SectionHeader } from "@/components/ui/SectionHeader";
import { getArticles } from "@/lib/teaching";
import { ACADEMY } from "@/lib/teaching";

export default function TeachingPage() {
  const articles = getArticles();

  return (
    <section className="px-5 py-20 md:px-8">
      <div className="mx-auto max-w-7xl">
        <SectionHeader
          eyebrow="ROARINSIGHT FUTURE TECH ACADEMY"
          title="A structured learning ecosystem for builders of the future."
          description="From digital literacy to AI, robotics, and entrepreneurship — everything is organized into schools of thought."
        />

        {/* 🧠 Academy Structure */}
        <div className="mt-12 grid gap-6 md:grid-cols-2">
          {Object.values(ACADEMY).map((school) => (
            <Card key={school.title}>
              <h2 className="text-xl font-bold text-white">
                {school.title}
              </h2>

              <p className="mt-3 text-sm text-steel">
                {school.description}
              </p>

              <div className="mt-4 flex flex-wrap gap-2">
                {school.subjects.map((s) => (
                  <Badge key={s} tone="cyan">
                    {s.replaceAll("_", " ")}
                  </Badge>
                ))}
              </div>
            </Card>
          ))}
        </div>

        {/* 📚 Articles (existing system stays) */}
        <div className="mt-16 grid gap-5 md:grid-cols-2">
          {articles.map((article) => (
            <Card key={article.slug}>
              <div className="flex flex-wrap gap-2">
                <Badge>{article.category}</Badge>
                <Badge tone="violet">{article.readTime}</Badge>
              </div>

              <h2 className="mt-5 text-2xl font-bold text-white">
                {article.title}
              </h2>

              <p className="mt-3 leading-7 text-steel">
                {article.summary}
              </p>

              <Link
                className="mt-6 inline-flex items-center gap-2 text-sm font-semibold text-cyan hover:text-mist"
                href={`/teaching/${article.slug}`}
              >
                Read article
                <ArrowRight className="h-4 w-4" />
              </Link>
            </Card>
          ))}
        </div>
      </div>
    </section>
  );
}