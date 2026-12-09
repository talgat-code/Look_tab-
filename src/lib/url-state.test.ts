import { describe, expect, it } from "vitest";
import type { ProductQuery } from "@/types";
import { parseProductQuery, toSearchParams } from "./url-state";

describe("parseProductQuery", () => {
  it("разбирает полный набор фильтров", () => {
    const params = new URLSearchParams(
      "q=худи&city=almaty&size=L,XL&style=streetwear,relaxed-fit&priceMin=5000&priceMax=18000&sale=1&sort=price_asc&page=2",
    );
    expect(parseProductQuery(params)).toEqual({
      text: "худи",
      city: "almaty",
      sizes: ["L", "XL"],
      styles: ["streetwear", "relaxed-fit"],
      priceMin: 5000,
      priceMax: 18000,
      onlyDiscounted: true,
      sort: "price_asc",
      page: 2,
    });
  });

  it("принимает searchParams из Next.js (объект, значения-массивы)", () => {
    expect(parseProductQuery({ size: ["M", "L"], style: "sport" })).toEqual({
      sizes: ["M", "L"],
      styles: ["sport"],
    });
  });

  it("разбирает пол, цвета и магазины", () => {
    expect(
      parseProductQuery(new URLSearchParams("gender=women&color=black,beige&store=step-bright")),
    ).toEqual({ gender: "women", colors: ["black", "beige"], stores: ["step-bright"] });
  });

  it("отбрасывает некорректные значения вместо ошибки", () => {
    const params = new URLSearchParams(
      "priceMin=abc&priceMax=-5&page=0&sort=hack&sale=yes&size=,,&gender=unisex&color=",
    );
    expect(parseProductQuery(params)).toEqual({});
  });

  it("убирает дубликаты и пустые элементы списков", () => {
    expect(parseProductQuery(new URLSearchParams("size=M,,M, L ")).sizes).toEqual(["M", "L"]);
  });

  it("не оставляет в результате ключей со значением undefined", () => {
    expect(Object.keys(parseProductQuery(new URLSearchParams("")))).toEqual([]);
  });
});

describe("toSearchParams", () => {
  it("не пишет в адрес значения по умолчанию", () => {
    expect(toSearchParams({ sort: "newest", page: 1 }).toString()).toBe("");
  });

  it("образует обратимое преобразование вместе с parseProductQuery", () => {
    const query: ProductQuery = {
      text: "джинсы",
      sizes: ["30", "32"],
      styles: ["streetwear"],
      category: "jeans",
      gender: "men",
      colors: ["indigo"],
      stores: ["step-bright", "gold-black"],
      priceMax: 20000,
      onlyDiscounted: true,
      onlyLastSize: true,
      sort: "price_desc",
      page: 3,
    };
    expect(parseProductQuery(toSearchParams(query))).toEqual(query);
  });
});
