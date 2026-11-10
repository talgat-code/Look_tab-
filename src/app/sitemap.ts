import type { MetadataRoute } from "next";
import { routes } from "@/config/navigation";
import { siteConfig } from "@/config/site";

/**
 * Только готовые страницы. Каталог, товары, магазины и подборки добавятся вместе с этапами
 * 3–5 (docs/ROADMAP.md): их адреса будут строиться из репозиториев.
 */
export default function sitemap(): MetadataRoute.Sitemap {
  return [
    {
      url: `${siteConfig.url}${routes.home}`,
      changeFrequency: "weekly",
      priority: 1,
    },
  ];
}
