import type { Metadata } from "next";
import { ProductDetail } from "@/components/storefront";
import { getPublicProduct } from "@/lib/public-catalog";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const product = await getPublicProduct(slug);
  if (!product) {
    return {
      title: "Digital product",
      robots: {
        index: true,
        follow: true,
        googleBot: {
          index: true,
          follow: true,
          "max-video-preview": -1,
          "max-image-preview": "large",
          "max-snippet": -1,
        },
      },
    };
  }

  const description =
    product.shortDescription || product.description.slice(0, 155);
  const url = `/shop/${encodeURIComponent(product.slug)}`;
  return {
    title: `${product.title} | RoarInsightCorp`,
    description,
    alternates: { canonical: url },
    openGraph: {
      type: "website",
      title: product.title,
      description,
      url,
      ...(product.thumbnail ? { images: [product.thumbnail] } : {}),
    },
    twitter: {
      card: product.thumbnail ? "summary_large_image" : "summary",
      title: product.title,
      description,
      ...(product.thumbnail ? { images: [product.thumbnail] } : {}),
    },
  };
}

export default async function ProductPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  return <ProductDetail slug={slug} />;
}
