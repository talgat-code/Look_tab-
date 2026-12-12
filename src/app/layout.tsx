import type { Metadata, Viewport } from "next";
import { connection } from "next/server";
import { BottomNav } from "@/components/layout/BottomNav";
import { Footer } from "@/components/layout/Footer";
import { Header } from "@/components/layout/Header";
import { fontVariables } from "@/config/fonts";
import { navItems } from "@/config/navigation";
import { cities, getCity, siteConfig } from "@/config/site";
import { ru } from "@/content/ru";
import { AccountSync } from "@/features/account/AccountSync";
import { FavoritesBadge } from "@/features/favorites/FavoritesBadge";
import { FavoritesLink } from "@/features/favorites/FavoritesLink";
import { isSupabaseConfigured } from "@/server/supabase/env";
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

/**
 * Все страницы рендерятся на запросе: только так Next ставит своим скриптам nonce из CSP
 * (src/proxy.ts). Статическая страница получила бы скрипты без nonce, и браузер их заблокировал бы.
 */
export default async function RootLayout({ children }: { children: React.ReactNode }) {
  await connection();
  const currentCity = getCity(siteConfig.defaultCity) ?? cities[0]!;

  return (
    <html lang={siteConfig.language} className={fontVariables}>
      <body className="flex min-h-dvh flex-col pb-bottom-nav md:pb-0">
        <a
          href="#main"
          className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-50 focus:rounded-full focus:bg-ink focus:px-4 focus:py-3 focus:text-paper"
        >
          {ru.common.skipToContent}
        </a>
        <Header
          items={navItems}
          cities={cities}
          currentCity={currentCity}
          favorites={<FavoritesLink />}
        />
        <main id="main" className="flex-1">
          {children}
        </main>
        <Footer year={new Date().getFullYear()} />
        <BottomNav items={navItems} favoritesBadge={<FavoritesBadge />} />
        {isSupabaseConfigured() && <AccountSync />}
      </body>
    </html>
  );
}
