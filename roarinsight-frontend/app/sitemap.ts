import type { MetadataRoute } from "next";

const siteUrl = "https://roarinsightcorp.vercel.app";
const apiBase =
  process.env.NEXT_PUBLIC_ROARINSIGHT_API_URL?.replace(/\/+$/, "") ??
  "http://localhost:8000/api/v1";

export const dynamic = "force-dynamic";

type SlugItem = { slug: string; updatedAt?: string };

async function getPublicSlugs(path: string): Promise<SlugItem[]> {
  try {
    const response = await fetch(`${apiBase}${path}`, {
      next: { revalidate: 3600 },
      signal: AbortSignal.timeout(5000),
    });
    if (!response.ok) return [];
    const data: unknown = await response.json();
    if (!Array.isArray(data)) return [];
    return data.filter(
      (item): item is SlugItem =>
        typeof item === "object" &&
        item !== null &&
        "slug" in item &&
        typeof item.slug === "string",
    );
  } catch {
    return [];
  }
}

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const [products, courses] = await Promise.all([
    getPublicSlugs("/commerce/products"),
    getPublicSlugs("/learning/courses"),
  ]);
  const corePages: MetadataRoute.Sitemap = [
    {
      url: siteUrl,
      changeFrequency: "weekly",
      priority: 1,
    },
    {
      url: `${siteUrl}/services`,
      changeFrequency: "monthly",
      priority: 0.9,
    },
    {
      url: `${siteUrl}/academy`,
      changeFrequency: "weekly",
      priority: 0.9,
    },
    {
      url: `${siteUrl}/shop`,
      changeFrequency: "weekly",
      priority: 0.8,
    },
  ];

  return [
    ...corePages,
    ...products.map((product) => ({
      url: `${siteUrl}/shop/${encodeURIComponent(product.slug)}`,
      ...(product.updatedAt ? { lastModified: new Date(product.updatedAt) } : {}),
      changeFrequency: "weekly" as const,
      priority: 0.7,
    })),
    ...courses.map((course) => ({
      url: `${siteUrl}/academy/${encodeURIComponent(course.slug)}`,
      ...(course.updatedAt ? { lastModified: new Date(course.updatedAt) } : {}),
      changeFrequency: "weekly" as const,
      priority: 0.7,
    })),
  ];
}
