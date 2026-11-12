import type { MetadataRoute } from "next";
import { routes } from "@/config/navigation";
import { siteConfig } from "@/config/site";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: "*",
      allow: "/",
      // Служебное и личное: витрина дизайна, API, избранное (у каждого своё).
      disallow: [routes.design, "/api/", routes.favorites],
    },
    sitemap: `${siteConfig.url}/sitemap.xml`,
  };
}
