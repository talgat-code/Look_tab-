import { describe, expect, it } from "vitest";
import { CATALOG_PAGE_SIZE, getCatalog } from "./get-catalog";

describe("getCatalog", () => {
  it("подставляет город и размер страницы по умолчанию", async () => {
    const { query, result } = await getCatalog({});
    expect(query.city).toBe("almaty");
    expect(result.pageSize).toBe(CATALOG_PAGE_SIZE);
    expect(result.total).toBeGreaterThan(0);
  });

  it("применяет фильтры из адреса", async () => {
    const { result } = await getCatalog({
      size: "L",
      priceMax: "18000",
      sale: "1",
      style: "relaxed-fit",
    });
    expect(result.items.length).toBeGreaterThan(0);
    for (const item of result.items) {
      expect(item.price).toBeLessThanOrEqual(18000);
      expect(item.oldPrice).toBeGreaterThan(item.price);
    }
  });

  it("не падает на мусоре в адресе", async () => {
    const { result } = await getCatalog({ priceMin: "abc", page: "-5", sort: "drop table" });
    expect(result.page).toBe(1);
  });

  it("overrides сильнее адреса: подборка не может быть переопределена ссылкой", async () => {
    const { result } = await getCatalog({ style: "sport" }, { styles: ["classic"] });
    expect(result.items.every((item) => item.styles.includes("classic"))).toBe(true);
  });

  it("город из другого региона даёт пустую выдачу, а не ошибку", async () => {
    const { result } = await getCatalog({ city: "astana" });
    expect(result.total).toBe(0);
    expect(result.pageCount).toBe(1);
  });
});
