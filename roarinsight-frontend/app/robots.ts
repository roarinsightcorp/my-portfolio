import type { MetadataRoute } from "next";

const siteUrl = "https://roarinsightcorp.com";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: "*",
        allow: "/",
        disallow: [
          "/admin",
          "/author",
          "/instructor",
          "/products/",
          "/academy/*/learn",
          "/account",
          "/cart",
          "/checkout",
          "/pay/",
          "/login",
          "/register",
          "/forgot-password",
          "/reset-password",
          "/change-password",
          "/verify-email",
          "/api/",
        ],
      },
    ],
    sitemap: `${siteUrl}/sitemap.xml`,
    host: siteUrl,
  };
}
