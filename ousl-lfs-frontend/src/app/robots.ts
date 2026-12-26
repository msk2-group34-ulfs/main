import type { MetadataRoute } from "next";

export default function robots(): MetadataRoute.Robots {
  const baseUrl = "https://findousl.codesolutiontech.com";

  return {
    rules: [
      {
        userAgent: "*",
        allow: ["/", "/items", "/login", "/register"],
        disallow: [
          "/admin",
          "/dashboard",
          "/claims",
          "/matches",
          "/settings",
          "/api",
        ],
      },
    ],
    sitemap: `${baseUrl}/sitemap.xml`,
  };
}