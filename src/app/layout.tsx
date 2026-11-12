import type { Metadata, Viewport } from "next";
import { Footer } from "@/components/layout/Footer";
import { Header } from "@/components/layout/Header";
import { fontVariables } from "@/config/fonts";
import { navItems } from "@/config/navigation";
import { getCity, siteConfig } from "@/config/site";
import { ru } from "@/content/ru";
import { FavoritesLink } from "@/features/favorites/FavoritesLink";
import "./globals.css";

export const metadata: Metadata = {
  metadataBase: new URL(siteConfig.url),
  applicationName: ru.site.name,
  title: {
    default: ru.site.titleDefault,
    template: `%s — ${ru.site.name}`,
  },
  description: ru.site.description,
  openGraph: {
    type: "website",
    locale: siteConfig.ogLocale,
    siteName: ru.site.name,
    title: ru.site.titleDefault,
    description: ru.site.description,
    url: "/",
  },
  twitter: {
    card: "summary_large_image",
    title: ru.site.titleDefault,
    description: ru.site.description,
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: siteConfig.themeColor,
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  const cityName = getCity(siteConfig.defaultCity)?.name ?? "";

  return (
    <html lang={siteConfig.language} className={fontVariables}>
      <body className="flex min-h-dvh flex-col">
        <a
          href="#main"
          className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-50 focus:rounded-sm focus:bg-ink focus:px-4 focus:py-3 focus:text-paper"
        >
          {ru.common.skipToContent}
        </a>
        <Header items={navItems} cityName={cityName} favorites={<FavoritesLink />} />
        <main id="main" className="flex-1">
          {children}
        </main>
        <Footer items={navItems} year={new Date().getFullYear()} />
      </body>
    </html>
  );
}
