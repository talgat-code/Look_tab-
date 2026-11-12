import { describe, expect, it } from "vitest";
import { normalizeSearchText } from "./normalize-search";

describe("normalizeSearchText", () => {
  it("переносит бюджет и размер из строки в фильтры, текст очищается", () => {
    expect(normalizeSearchText({ text: "чёрные брюки, M, до 20 000 ₸" })).toEqual({
      query: { text: "чёрные брюки", sizes: ["M"], priceMax: 20000 },
      changed: true,
    });
  });

  it("если остался только бюджет, текста нет совсем", () => {
    const { query } = normalizeSearchText({ text: "до 18000" });
    expect(query).toEqual({ priceMax: 18000 });
    expect("text" in query).toBe(false);
  });

  it("явные фильтры сильнее строки: бюджет из адреса не перезаписывается, текст про него остаётся", () => {
    const result = normalizeSearchText({ text: "худи до 18000", priceMax: 25000 });
    expect(result).toEqual({ query: { text: "худи до 18000", priceMax: 25000 }, changed: false });
  });

  it("явные размеры не трогают бюджет из строки", () => {
    const result = normalizeSearchText({ text: "худи размер L, до 18000", sizes: ["M"] });
    expect(result.query).toEqual({ text: "худи размер L", sizes: ["M"], priceMax: 18000 });
    expect(result.changed).toBe(true);
  });

  it("запрос без условий не меняется", () => {
    const query = { text: "классика для учёбы", styles: ["classic"] };
    expect(normalizeSearchText(query)).toEqual({ query, changed: false });
    expect(normalizeSearchText({})).toEqual({ query: {}, changed: false });
  });

  it("не зацикливается: результат нормализации повторно не меняется", () => {
    const first = normalizeSearchText({ text: "худи, размер L, до 18 000 ₸" });
    expect(first.changed).toBe(true);
    expect(normalizeSearchText(first.query).changed).toBe(false);
  });

  it("сбрасывает номер страницы: набор результатов уже другой", () => {
    const { query } = normalizeSearchText({ text: "худи до 18000", page: 3 });
    expect("page" in query).toBe(false);
  });

  it("не мутирует исходный объект", () => {
    const original = { text: "худи до 18000" };
    normalizeSearchText(original);
    expect(original).toEqual({ text: "худи до 18000" });
  });
});
