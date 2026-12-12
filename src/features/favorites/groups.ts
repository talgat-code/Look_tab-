import { getDiscountPercent } from "@/lib/product";
import type { ProductWithStore, Store } from "@/types";
import type { FavoriteEntry } from "./resolve";

export const FAVORITES_SORTS = ["saved", "price_asc", "price_desc", "discount", "store"] as const;
export type FavoritesSort = (typeof FAVORITES_SORTS)[number];

export const isFavoritesSort = (value: string): value is FavoritesSort =>
  (FAVORITES_SORTS as readonly string[]).includes(value);

export interface FavoriteGroups {
  available: ProductWithStore[];
  soldOut: ProductWithStore[];
  gone: string[];
}

/** «В наличии / продано / удалено» в порядке сохранения. */
export function groupFavorites(entries: readonly FavoriteEntry[]): FavoriteGroups {
  const groups: FavoriteGroups = { available: [], soldOut: [], gone: [] };
  for (const entry of entries) {
    if (entry.state === "available") groups.available.push(entry.product);
    else if (entry.state === "sold_out") groups.soldOut.push(entry.product);
    else groups.gone.push(entry.id);
  }
  return groups;
}

/** Сортировка без изменения входного массива; при равенстве — порядок сохранения. */
export function sortFavorites(
  products: readonly ProductWithStore[],
  sort: FavoritesSort,
): ProductWithStore[] {
  const indexed = products.map((product, index) => ({ product, index }));
  const by: Record<FavoritesSort, (a: ProductWithStore, b: ProductWithStore) => number> = {
    saved: () => 0,
    price_asc: (a, b) => a.price - b.price,
    price_desc: (a, b) => b.price - a.price,
    discount: (a, b) => getDiscountPercent(b) - getDiscountPercent(a),
    store: (a, b) => a.store.name.localeCompare(b.store.name, "ru"),
  };
  return indexed
    .sort((a, b) => by[sort](a.product, b.product) || a.index - b.index)
    .map(({ product }) => product);
}

/** Магазины, где лежат сохранённые вещи: больше вещей — выше. */
export function favoriteStores(
  products: readonly ProductWithStore[],
): { store: Store; count: number }[] {
  const counts = new Map<string, { store: Store; count: number }>();
  for (const product of products) {
    const current = counts.get(product.store.id);
    if (current) current.count += 1;
    else counts.set(product.store.id, { store: product.store, count: 1 });
  }
  return [...counts.values()].sort(
    (a, b) => b.count - a.count || a.store.name.localeCompare(b.store.name, "ru"),
  );
}

/** Ссылка «поделиться»: /favorites?shared=id1,id2 (не больше 100 id). */
export function shareFavoritesUrl(origin: string, ids: readonly string[]): string {
  const url = new URL("/favorites", origin);
  url.searchParams.set("shared", ids.slice(0, 100).join(","));
  return url.toString();
}
