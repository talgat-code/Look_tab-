import { describe, expect, it } from "vitest";
import { parseProductQuery } from "@/lib/url-state";
import {
  buildActiveFilters,
  buildEmptySuggestions,
  catalogHref,
  countPanelFilters,
} from "./active-filters";

const titles = { streetwear: "Streetwear", classic: "Классика" };
const hrefQuery = (href: string) =>
  parseProductQuery(new URLSearchParams(href.split("?")[1] ?? ""));

describe("catalogHref", () => {
  it("без фильтров — чистый /catalog", () => {
    expect(catalogHref({})).toBe("/catalog");
  });

  it("не переносит номер страницы", () => {
    expect(catalogHref({ text: "худи", page: 4 })).toBe("/catalog?q=%D1%85%D1%83%D0%B4%D0%B8");
  });
});

describe("buildActiveFilters", () => {
  const query = {
    text: "худи",
    sizes: ["L", "XL"],
    styles: ["streetwear"],
    priceMin: 5000,
    priceMax: 18000,
    onlyDiscounted: true,
    onlyLastSize: true,
    onlyNew: true,
    sort: "price_asc" as const,
    page: 2,
  };

  it("даёт чип на каждое условие, сортировка и страница чипами не являются", () => {
    const filters = buildActiveFilters(query, { styles: titles });
    expect(filters.map((f) => f.key)).toEqual([
      "text",
      "size:L",
      "size:XL",
      "style:streetwear",
      "priceMin",
      "priceMax",
      "sale",
      "last",
      "new",
    ]);
  });

  it("подписи человеческие: размеры, стили по названию, цены с ₸", () => {
    const labels = buildActiveFilters(query, { styles: titles }).map((f) => f.label);
    expect(labels).toContain("Размер L");
    expect(labels).toContain("Streetwear");
    expect(labels).toContain("от 5 000 ₸");
    expect(labels).toContain("до 18 000 ₸");
  });

  it("ссылка чипа снимает только этот фильтр и сохраняет остальные, включая сортировку", () => {
    const sizeL = buildActiveFilters(query, { styles: titles }).find((f) => f.key === "size:L")!;
    expect(hrefQuery(sizeL.removeHref)).toEqual({
      text: "худи",
      sizes: ["XL"],
      styles: ["streetwear"],
      priceMin: 5000,
      priceMax: 18000,
      onlyDiscounted: true,
      onlyLastSize: true,
      onlyNew: true,
      sort: "price_asc",
    });
  });

  it("снятие последнего размера убирает параметр целиком", () => {
    const only = buildActiveFilters({ sizes: ["M"] }, { styles: titles })[0]!;
    expect(only.removeHref).toBe("/catalog");
  });

  it("город по умолчанию не показывается, другой — показывается", () => {
    expect(buildActiveFilters({ city: "almaty" }, { styles: titles })).toEqual([]);
    expect(buildActiveFilters({ city: "astana" }, { styles: titles })).toHaveLength(1);
  });

  it("неизвестный стиль показывается по slug, а не пропадает", () => {
    expect(buildActiveFilters({ styles: ["mystery"] }, { styles: titles })[0]!.label).toBe(
      "mystery",
    );
  });

  it("пустой запрос — нет чипов", () => {
    expect(buildActiveFilters({}, { styles: titles })).toEqual([]);
  });
});

describe("buildEmptySuggestions", () => {
  it("предлагает ослабить каждое действующее условие", () => {
    const suggestions = buildEmptySuggestions({
      text: "худи",
      sizes: ["L"],
      priceMax: 5000,
      styles: ["classic"],
      onlyDiscounted: true,
    });
    expect(suggestions.map((s) => s.key)).toEqual(["text", "sizes", "price", "styles", "sale"]);
  });

  it("каждая подсказка убирает именно своё условие", () => {
    const query = { text: "худи", sizes: ["L"], priceMin: 1000, priceMax: 5000 };
    const price = buildEmptySuggestions(query).find((s) => s.key === "price")!;
    expect(hrefQuery(price.href)).toEqual({ text: "худи", sizes: ["L"] });
  });

  it("новые измерения: пол, категория, цвет, магазин", () => {
    const keys = buildEmptySuggestions({
      gender: "women",
      category: "dresses",
      colors: ["black"],
      stores: ["a-dress"],
    }).map((s) => s.key);
    expect(keys).toEqual(["gender", "category", "colors", "stores"]);
  });

  it("на странице магазина ссылки ведут на неё же", () => {
    const [first] = buildEmptySuggestions({ sizes: ["M"] }, "/stores/step-bright");
    expect(first!.href).toBe("/stores/step-bright");
  });

  it("без условий подсказок нет", () => {
    expect(buildEmptySuggestions({})).toEqual([]);
  });
});

describe("buildActiveFilters: новые фильтры", () => {
  it("подписывает пол, категорию, цвет и магазин по справочникам", () => {
    const labels = buildActiveFilters(
      { gender: "men", category: "jeans", colors: ["indigo"], stores: ["gold"] },
      {
        categories: { jeans: "Джинсы" },
        colors: { indigo: "индиго" },
        stores: { gold: "Gold & Black" },
      },
    ).map((f) => f.label);
    expect(labels).toEqual(["Мужчинам", "Джинсы", "Цвет: индиго", "Gold & Black"]);
  });
});

describe("countPanelFilters", () => {
  it("считает фильтры панели, а не текст и сортировку", () => {
    expect(countPanelFilters({ text: "x", sort: "discount", page: 2 })).toBe(0);
    expect(
      countPanelFilters({ sizes: ["L", "M"], styles: ["a"], priceMax: 1, onlyDiscounted: true }),
    ).toBe(5);
    expect(countPanelFilters({ gender: "women", category: "x", colors: ["a", "b"] })).toBe(4);
  });
});
