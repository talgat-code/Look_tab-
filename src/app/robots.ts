import type { MetadataRoute } from "next";
import { routes } from "@/config/navigation";
import { siteConfig } from "@/config/site";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: "*",
      allow: "/",
      // Служебное и личное: витрина дизайна, API, избранное, вход, профиль, кабинет, админка.
      disallow: [
        routes.design,
        "/api/",
        routes.favorites,
        routes.login(),
        routes.profile,
        routes.dashboard,
        routes.admin,
      ],
    },
    sitemap: `${siteConfig.url}/sitemap.xml`,
  };
}
