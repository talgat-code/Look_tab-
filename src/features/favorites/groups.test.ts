import { describe, expect, it } from "vitest";
import { productRepository } from "@/server/repositories";
import type { ProductWithStore } from "@/types";
import {
  favoriteStores,
  groupFavorites,
  isFavoritesSort,
  shareFavoritesUrl,
  sortFavorites,
} from "./groups";
import { resolveFavorites } from "./resolve";

async function sample(): Promise<ProductWithStore[]> {
  return (await productRepository.list({ pageSize: 6 })).items;
}

describe("избранное: группы и сортировка", () => {
  it("делит на в наличии / продано / удалено, порядок сохранения не меняется", async () => {
    const sold = await productRepository.getBySlug("kurtka-steganaya-muzhskaya", {
      includeUnavailable: true,
    });
    const [a, b] = await sample();
    const entries = await resolveFavorites([a!.id, sold!.id, "p-unknown", b!.id]);
    const groups = groupFavorites(entries);
    expect(groups.available.map((p) => p.id)).toEqual([a!.id, b!.id]);
    expect(groups.soldOut.map((p) => p.id)).toEqual([sold!.id]);
    expect(groups.gone).toEqual(["p-unknown"]);
  });

  it("сортирует по цене, скидке и магазину, не трогая вход", async () => {
    const items = await sample();
    const before = items.map((p) => p.id);
    const asc = sortFavorites(items, "price_asc").map((p) => p.price);
    expect(asc).toEqual([...asc].sort((x, y) => x - y));
    const desc = sortFavorites(items, "price_desc").map((p) => p.price);
    expect(desc).toEqual([...desc].sort((x, y) => y - x));
    expect(sortFavorites(items, "saved").map((p) => p.id)).toEqual(before);
    const stores = sortFavorites(items, "store").map((p) => p.store.name);
    expect(stores).toEqual([...stores].sort((x, y) => x.localeCompare(y, "ru")));
    expect(items.map((p) => p.id)).toEqual(before);
  });

  it("магазины: счётчики, больше вещей — выше", async () => {
    const items = await sample();
    const stores = favoriteStores(items);
    expect(stores.reduce((sum, s) => sum + s.count, 0)).toBe(items.length);
    for (let i = 1; i < stores.length; i++) {
      expect(stores[i - 1]!.count).toBeGreaterThanOrEqual(stores[i]!.count);
    }
  });

  it("ссылка поделиться и проверка сортировки", () => {
    expect(shareFavoritesUrl("https://looktab.kz", ["p-001", "p-002"])).toBe(
      "https://looktab.kz/favorites?shared=p-001%2Cp-002",
    );
    expect(isFavoritesSort("price_asc")).toBe(true);
    expect(isFavoritesSort("rand")).toBe(false);
  });
});
