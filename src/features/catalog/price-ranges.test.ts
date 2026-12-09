import { describe, expect, it } from "vitest";
import { PRICE_RANGES, priceRangeLabel, priceRangeOptions } from "./price-ranges";

const NBSP = "\u00a0";

describe("priceRangeLabel", () => {
  it("до, между и от — с неразрывными пробелами и одним знаком ₸", () => {
    expect(priceRangeLabel({ max: 10000 })).toBe(`до 10${NBSP}000${NBSP}₸`);
    expect(priceRangeLabel({ min: 10000, max: 20000 })).toBe(`10${NBSP}000 – 20${NBSP}000${NBSP}₸`);
    expect(priceRangeLabel({ min: 40000 })).toBe(`от 40${NBSP}000${NBSP}₸`);
  });
});

describe("priceRangeOptions", () => {
  it("соединяет диапазоны со счётчиками по порядку", () => {
    const options = priceRangeOptions([3, 5]);
    expect(options).toHaveLength(PRICE_RANGES.length);
    expect(options[0]).toMatchObject({ max: 10000, count: 3 });
    expect(options[1]).toMatchObject({ min: 10000, max: 20000, count: 5 });
    expect(options[3]!.count).toBe(0);
  });
});
