import type { MetadataRoute } from "next";
import { routes } from "@/config/navigation";
import { siteConfig } from "@/config/site";
import { ru } from "@/content/ru";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: ru.site.titleDefault,
    short_name: ru.site.name,
    description: ru.site.description,
    lang: siteConfig.language,
    start_url: routes.home,
    display: "standalone",
    background_color: siteConfig.themeColor,
    theme_color: siteConfig.brandColor,
    icons: [
      { src: "/icon.png", sizes: "512x512", type: "image/png", purpose: "any" },
      { src: "/brand/icon-maskable.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
      { src: "/apple-icon.png", sizes: "180x180", type: "image/png" },
    ],
  };
}
