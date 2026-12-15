import type { MetadataRoute } from "next";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: { userAgent: "*", allow: "/" },
    sitemap: "https://apps.roarinsightcorp.com/sitemap.xml",
    host: "https://apps.roarinsightcorp.com",
  };
}
