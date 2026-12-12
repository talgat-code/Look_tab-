/** Адреса страниц. Меняются только здесь. */
export const routes = {
  home: "/",
  catalog: "/catalog",
  /** Подборка — это каталог с фильтром по стилю. */
  collection: (slug: string) => `/catalog?style=${slug}`,
  product: (slug: string) => `/product/${slug}`,
  stores: "/stores",
  store: (slug: string) => `/stores/${slug}`,
  favorites: "/favorites",
  profile: "/profile",
  login: (next?: string) => (next ? `/login?next=${encodeURIComponent(next)}` : "/login"),
  dashboard: "/dashboard",
  dashboardNewProduct: "/dashboard/products/new",
  dashboardProduct: (id: string) => `/dashboard/products/${id}`,
  dashboardSettings: "/dashboard/settings",
  admin: "/admin",
  forStores: "/#for-stores",
  about: "/about",
  privacy: "/privacy",
  design: "/design",
} as const;

export type NavKey = "home" | "catalog" | "stores" | "favorites" | "profile";

export interface NavItem {
  key: NavKey;
  href: string;
}

/** Разделы сайта: нижнее меню телефона и шапка десктопа (без «Главной» — её заменяет логотип). */
export const navItems: readonly NavItem[] = [
  { key: "home", href: routes.home },
  { key: "catalog", href: routes.catalog },
  { key: "stores", href: routes.stores },
  { key: "favorites", href: routes.favorites },
  { key: "profile", href: routes.profile },
];

/** Страницы со своей нижней панелью действий: общее нижнее меню там не показываем. */
export const ownBottomBarPrefixes = ["/product/"] as const;

export type FooterLinkKey = "forStores" | "about" | "privacy";

export const footerLinks: readonly { key: FooterLinkKey; href: string }[] = [
  { key: "forStores", href: routes.forStores },
  { key: "about", href: routes.about },
  { key: "privacy", href: routes.privacy },
];
