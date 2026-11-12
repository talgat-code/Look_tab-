/** Адреса страниц. Меняются только здесь. */
export const routes = {
  home: "/",
  catalog: "/catalog",
  /** Подборка — это каталог с фильтром по стилю. */
  collection: (slug: string) => `/catalog?style=${slug}`,
  product: (slug: string) => `/product/${slug}`,
  favorites: "/favorites",
  forStores: "/#for-stores",
  about: "/about",
  privacy: "/privacy",
  design: "/design",
} as const;

export type NavKey = "catalog" | "forStores";

export interface NavItem {
  key: NavKey;
  href: string;
}

/** Пункты основного меню. «Избранное» со счётчиком шапка рисует отдельно. */
export const navItems: readonly NavItem[] = [
  { key: "catalog", href: routes.catalog },
  { key: "forStores", href: routes.forStores },
];

export type FooterLinkKey = "about" | "privacy";

export const footerLinks: readonly { key: FooterLinkKey; href: string }[] = [
  { key: "about", href: routes.about },
  { key: "privacy", href: routes.privacy },
];
