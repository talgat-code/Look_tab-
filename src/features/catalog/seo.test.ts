import { describe, expect, it } from "vitest";
import { getCatalogSeo } from "./seo";

const styles = ["streetwear", "classic"];

describe("getCatalogSeo", () => {
  it("чистый каталог индексируется", () => {
    expect(getCatalogSeo({}, styles)).toEqual({ indexable: true, canonicalQuery: {} });
  });

  it("подборка (один известный стиль) индексируется", () => {
    expect(getCatalogSeo({ styles: ["streetwear"] }, styles)).toEqual({
      indexable: true,
      canonicalQuery: { styles: ["streetwear"] },
    });
  });

  it("страницы пагинации индексируются, первая страница каноническая без page", () => {
    expect(getCatalogSeo({ page: 2 }, styles).canonicalQuery).toEqual({ page: 2 });
    expect(getCatalogSeo({ styles: ["classic"], page: 3 }, styles).canonicalQuery).toEqual({
      styles: ["classic"],
      page: 3,
    });
    expect(getCatalogSeo({ page: 1 }, styles).canonicalQuery).toEqual({});
  });

  it.each([
    ["поиск", { text: "худи" }],
    ["размер", { sizes: ["L"] }],
    ["цена", { priceMax: 18000 }],
    ["скидка", { onlyDiscounted: true }],
    ["последний размер", { onlyLastSize: true }],
    ["сортировка", { sort: "price_asc" as const }],
    ["город явно", { city: "almaty" }],
    ["два стиля", { styles: ["streetwear", "classic"] }],
    ["неизвестный стиль", { styles: ["mystery"] }],
    ["подборка плюс размер", { styles: ["streetwear"], sizes: ["L"] }],
  ])("не индексируется: %s", (_name, query) => {
    expect(getCatalogSeo(query, styles)).toEqual({ indexable: false, canonicalQuery: {} });
  });
});
