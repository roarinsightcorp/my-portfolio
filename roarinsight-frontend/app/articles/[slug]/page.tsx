import type { Metadata } from "next";
import { ArticleDetailPage } from "@/components/article-detail";
import { getPublicArticle } from "@/lib/public-catalog";

type Props = {
  params: Promise<{ slug: string }>;
};

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const article = await getPublicArticle(slug);
  if (!article) {
    return {
      title: "Journal Article | RoarInsightCorp",
      description: "Read engineering and technology articles from RoarInsightCorp.",
    };
  }
  return {
    title: `${article.title} | RoarInsightCorp Journal`,
    description: article.excerpt,
    alternates: { canonical: `/articles/${encodeURIComponent(article.slug)}` },
    openGraph: {
      title: article.title,
      description: article.excerpt,
      url: `/articles/${encodeURIComponent(article.slug)}`,
      ...(article.coverImage ? { images: [article.coverImage] } : {}),
    },
  };
}

export default function Page() {
  return <ArticleDetailPage />;
}
