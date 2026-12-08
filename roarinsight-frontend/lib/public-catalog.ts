const apiBase =
  process.env.NEXT_PUBLIC_ROARINSIGHT_API_URL?.replace(/\/+$/, "") ??
  "http://localhost:3000/api/v1";

export type PublicProduct = {
  title: string;
  slug: string;
  shortDescription: string;
  description: string;
  thumbnail?: string | null;
  updatedAt?: string;
};

export type PublicCourse = {
  title: string;
  slug: string;
  shortSummary: string;
  description: string;
  track: string;
  level: string;
  ageGroup?: string | null;
  priceNgn: number;
  priceUsd: number;
  isFree: boolean;
  thumbnail?: string | null;
  instructor?: { username: string } | null;
  modules?: { id: string; title: string }[];
  updatedAt?: string;
};

async function getPublicItem<T>(path: string): Promise<T | null> {
  try {
    const response = await fetch(`${apiBase}${path}`, {
      next: { revalidate: 3600 },
      signal: AbortSignal.timeout(5000),
    });
    if (!response.ok) return null;
    return (await response.json()) as T;
  } catch {
    return null;
  }
}

export function getPublicProduct(slug: string) {
  return getPublicItem<PublicProduct>(
    `/commerce/products/${encodeURIComponent(slug)}`,
  );
}

export function getPublicCourse(slug: string) {
  return getPublicItem<PublicCourse>(
    `/learning/courses/${encodeURIComponent(slug)}`,
  );
}
