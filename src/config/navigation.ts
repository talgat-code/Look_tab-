import { isDev } from "./site";

/** Адреса страниц. Меняются только здесь. */
export const routes = {
  home: "/",
  catalog: "/catalog",
  collections: "/collections",
  collection: (slug: string) => `/collections/${slug}`,
  stores: "/stores",
  store: (slug: string) => `/stores/${slug}`,
  product: (slug: string) => `/catalog/${slug}`,
  forStores: "/for-stores",
  design: "/design",
} as const;

export type NavKey = "catalog" | "collections" | "stores" | "forStores";

export interface NavItem {
  key: NavKey;
  href: string;
  /** false — страница ещё не сделана (см. docs/ROADMAP.md); в production пункт скрыт. */
  live: boolean;
}

export const navItems: readonly NavItem[] = [
  { key: "catalog", href: routes.catalog, live: false },
  { key: "collections", href: routes.collections, live: false },
  { key: "stores", href: routes.stores, live: false },
  { key: "forStores", href: routes.forStores, live: false },
];

/** В dev показываем и запланированные пункты, чтобы видеть итоговую шапку. */
export function getNavItems(includePlanned: boolean = isDev): NavItem[] {
  return navItems.filter((item) => item.live || includePlanned);
}
