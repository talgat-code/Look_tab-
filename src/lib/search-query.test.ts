import { describe, expect, it } from "vitest";
import { extractSearchFilters } from "./search-query";

describe("extractSearchFilters: бюджет", () => {
  it.each([
    ["худи до 18000", 18000, "худи"],
    ["худи до 18 000", 18000, "худи"],
    ["худи до 18 000 ₸", 18000, "худи"],
    ["худи до 18 000 тенге", 18000, "худи"],
    ["худи до 18000тг", 18000, "худи"],
    ["до 20 000 ₸ чёрные брюки", 20000, "чёрные брюки"],
    ["куртка до 25к", 25000, "куртка"],
    ["куртка до 25 тыс", 25000, "куртка"],
    ["ДО 10 000", 10000, ""],
  ])("«%s» → priceMax %i, текст «%s»", (input, priceMax, text) => {
    expect(extractSearchFilters(input)).toEqual({ text, priceMax, sizes: [] });
  });

  it.each([
    "платье до колена",
    "до 5 лет",
    "до 500",
    "худи подо 18000",
    "обновлено до 18000х",
    "худи 18000",
    "до",
  ])("не трогает сомнительное: «%s»", (input) => {
    const result = extractSearchFilters(input);
    expect(result.priceMax).toBeUndefined();
    expect(result.text).toBe(input);
  });

  it("не принимает нереалистичную сумму", () => {
    expect(extractSearchFilters("до 99 999 999").priceMax).toBeUndefined();
  });
});

describe("extractSearchFilters: размеры", () => {
  it.each([
    ["худи размер L", ["L"], "худи"],
    ["худи размер l", ["L"], "худи"],
    ["худи размер L, XL", ["L", "XL"], "худи"],
    ["худи размеры M и L", ["M", "L"], "худи"],
    ["худи размер M/L", ["M", "L"], "худи"],
    ["джинсы размер 32", ["32"], "джинсы"],
    ["худи размер М", ["M"], "худи"],
    ["худи р-р L", ["L"], "худи"],
    ["чёрные брюки, M", ["M"], "чёрные брюки"],
    ["брюки XL", ["XL"], "брюки"],
  ])("«%s» → %j", (input, sizes, text) => {
    expect(extractSearchFilters(input)).toEqual({ text, sizes });
  });

  it.each([
    "худи m",
    "худи с карманами",
    "Мужская рубашка",
    "размер",
    "размер 5",
    "размер 99",
    "размер L-образный",
    "XLarge куртка",
    "модель MAX",
  ])("не принимает за размер: «%s»", (input) => {
    expect(extractSearchFilters(input).sizes).toEqual([]);
  });

  it("слова после размера остаются в тексте", () => {
    expect(extractSearchFilters("размер L красный")).toEqual({ text: "красный", sizes: ["L"] });
  });
});

describe("extractSearchFilters: совместно", () => {
  it("пример с лендинга: «чёрные брюки, M, до 20 000 ₸»", () => {
    expect(extractSearchFilters("чёрные брюки, M, до 20 000 ₸")).toEqual({
      text: "чёрные брюки",
      priceMax: 20000,
      sizes: ["M"],
    });
  });

  it("пример из ТЗ: «худи свободного кроя, размер L, до 18 000 ₸»", () => {
    expect(extractSearchFilters("худи свободного кроя, размер L, до 18 000 ₸")).toEqual({
      text: "худи свободного кроя",
      priceMax: 18000,
      sizes: ["L"],
    });
  });

  it("запрос без условий возвращается как есть", () => {
    expect(extractSearchFilters("классика для учёбы")).toEqual({
      text: "классика для учёбы",
      sizes: [],
    });
    expect(extractSearchFilters("")).toEqual({ text: "", sizes: [] });
  });

  it("убирает дубликаты размеров", () => {
    expect(extractSearchFilters("худи размер L, L").sizes).toEqual(["L"]);
  });
});

describe("extractSearchFilters: выборочно", () => {
  it("можно не трогать бюджет", () => {
    expect(extractSearchFilters("худи размер L, до 18 000", { budget: false })).toEqual({
      text: "худи до 18 000",
      sizes: ["L"],
    });
  });

  it("можно не трогать размеры", () => {
    expect(extractSearchFilters("худи размер L, до 18 000", { sizes: false })).toEqual({
      text: "худи размер L",
      priceMax: 18000,
      sizes: [],
    });
  });
});
