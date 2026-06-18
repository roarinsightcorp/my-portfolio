import { notFound } from "next/navigation";
import { Badge } from "@/components/ui/Badge";
import { getArticleBySlug, getArticles } from "@/lib/teaching";
import { CURRICULUM } from "@/lib/curriculum";

type ArticlePageProps = {
  params: Promise<{ slug: string }>;
};
export function getSubjectFromCategory(category?: string) {
  if (!category) return undefined;

  return Object.values(CURRICULUM).find((c) =>
    c.keywords.some((k) =>
      category.toLowerCase().includes(k.toLowerCase())
    )
  );
} 
export function generateStaticParams() {
  return getArticles().map((article) => ({ slug: article.slug }));
}

export async function generateMetadata({ params }: ArticlePageProps) {
  const { slug } = await params;
  const article = getArticleBySlug(slug);

  return {
    title: article?.title ?? "Article",
  };
}

export default async function ArticlePage({ params }: ArticlePageProps) {
  const { slug } = await params;
  const article = getArticleBySlug(slug);
  const subject = getSubjectFromCategory(article.category);

  if (!article) {
    notFound();
  }

  return (
    <article className="px-5 py-20 md:px-8">
      <div className="mx-auto max-w-3xl">
        <div className="flex flex-wrap gap-2">
          <Badge>{article.category}</Badge>
          <Badge tone="violet">{article.readTime}</Badge>
        </div>
        <h1 className="mt-6 text-4xl font-black leading-tight text-white md:text-5xl">{article.title}</h1>
        <p className="mt-5 text-lg leading-8 text-steel">{article.summary}</p>
        <div className="prose prose-invert mt-10 max-w-none rounded-lg border border-steel/15 bg-panel/60 p-6">
          {/* <h2>Start with the practical question</h2>
          <p>
            This article page is wired for Phase 1. Replace this placeholder with MDX content as your
            teaching library grows.
          </p>
          <h2>What readers should leave with</h2>
          <p>
            Each article should explain one idea clearly, connect it to real-world building, and give the
            reader a next step they can actually use.
          </p> */}
          {subject && (
            <div className="mt-8 rounded-lg border border-steel/20 bg-panel/60 p-5">
              <h3 className="text-white font-semibold">
                Learning Path Context
              </h3>

              <p className="mt-2 text-sm text-steel">
                {subject.purpose}
              </p>

              <div className="mt-4">
                <p className="text-xs text-steel uppercase">
                  Modules
                </p>

                <ul className="mt-2 text-sm text-steel space-y-1">
                  {subject.modules.map((m) => (
                    <li key={m}>• {m}</li>
                  ))}
                </ul>
              </div>

              <p className="mt-4 text-xs text-cyan">
                Expected Outcome: {subject.outcome}
              </p>
            </div>
          )}
        </div>
      </div>
    </article>
  );
}
