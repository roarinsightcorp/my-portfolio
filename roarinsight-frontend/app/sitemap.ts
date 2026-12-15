import type { MetadataRoute } from "next";
import { seoServicePages } from "@/lib/seo-service-pages";

const siteUrl = "https://roarinsightcorp.com";
const apiBase = process.env.NEXT_PUBLIC_ROARINSIGHT_API_URL?.replace(/\/+$/, "");

// Revalidate the sitemap every hour instead of forcing dynamic execution on every hit
export const revalidate = 3600;

type SlugItem = { slug: string; updatedAt?: string; createdAt?: string };

async function getPublicSlugs(path: string): Promise<SlugItem[]> {
  if (!apiBase) {
    console.warn(`[Sitemap] Missing NEXT_PUBLIC_ROARINSIGHT_API_URL for ${path}`);
    return [];
  }

  try {
    const response = await fetch(`${apiBase}${path}`, {
      next: { revalidate: 3600 },
      signal: AbortSignal.timeout(15000), // 15s timeout to survive backend cold starts
    });

    if (!response.ok) return [];

    const payload: unknown = await response.json();
    const list = Array.isArray(payload)
      ? payload
      : typeof payload === "object" &&
          payload !== null &&
          "data" in payload &&
          Array.isArray((payload as { data: unknown }).data)
        ? (payload as { data: unknown[] }).data
        : [];

    return list.filter(
      (item): item is SlugItem =>
        typeof item === "object" &&
        item !== null &&
        "slug" in item &&
        typeof item.slug === "string" &&
        item.slug.trim().length > 0
    );
  } catch (error) {
    console.error(`[Sitemap] Failed fetching ${path}:`, error);
    return [];
  }
}

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const [products, courses, articles, projects] = await Promise.all([
    getPublicSlugs("/commerce/products"),
    getPublicSlugs("/learning/courses"),
    getPublicSlugs("/content/articles?page=1&limit=1000"),
    getPublicSlugs("/content/projects"),
  ]);

  const now = new Date();

  const corePages: MetadataRoute.Sitemap = [
    { url: siteUrl, lastModified: now, changeFrequency: "weekly", priority: 1.0 },
    { url: `${siteUrl}/services`, lastModified: now, changeFrequency: "weekly", priority: 0.9 },
    ...seoServicePages.map((service) => ({
      url: `${siteUrl}/services/${service.slug}`,
      lastModified: now,
      changeFrequency: "monthly" as const,
      priority: 0.8,
    })),
    { url: `${siteUrl}/products`, lastModified: now, changeFrequency: "weekly", priority: 0.8 },
    { url: `${siteUrl}/academy`, lastModified: now, changeFrequency: "weekly", priority: 0.9 },
    { url: `${siteUrl}/shop`, lastModified: now, changeFrequency: "weekly", priority: 0.8 },
    { url: `${siteUrl}/articles`, lastModified: now, changeFrequency: "daily", priority: 0.8 },
    { url: `${siteUrl}/contact`, lastModified: now, changeFrequency: "monthly", priority: 0.8 },
    { url: `${siteUrl}/certificates/verify`, lastModified: now, changeFrequency: "monthly", priority: 0.6 },
  ];

  const mapItems = (
    items: SlugItem[],
    prefix: string,
    freq: "daily" | "weekly" | "monthly",
    priority: number
  ): MetadataRoute.Sitemap =>
    items.map((item) => {
      const dateStr = item.updatedAt || item.createdAt;
      return {
        url: `${siteUrl}${prefix}/${encodeURIComponent(item.slug)}`,
        lastModified: dateStr ? new Date(dateStr) : now,
        changeFrequency: freq,
        priority,
      };
    });

  return [
    ...corePages,
    ...mapItems(products, "/shop", "weekly", 0.7),
    ...mapItems(courses, "/academy", "weekly", 0.7),
    ...mapItems(articles, "/articles", "weekly", 0.7),
    ...mapItems(projects, "/projects", "monthly", 0.7),
  ];
}
