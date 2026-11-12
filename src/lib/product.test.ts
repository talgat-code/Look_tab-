import { describe, expect, it } from "vitest";
import type { Product } from "@/types";
import {
  compareSizes,
  getAllSizes,
  getDiscountPercent,
  getInStockColors,
  getInStockSizes,
  hasLastSize,
  isDiscounted,
  isNewProduct,
  isPurchasable,
  isStale,
} from "./product";

const NOW = new Date(2026, 10, 10, 12, 0);

function variant(size: string, color: string, inStock: boolean) {
  return { size, color, inStock };
}

const base: Pick<Product, "status" | "variants"> = {
  status: "active",
  variants: [
    variant("M", "чёрный", true),
    variant("L", "чёрный", true),
    variant("XL", "чёрный", false),
    variant("M", "белый", false),
  ],
};

describe("размеры и наличие", () => {
  it("берёт только размеры в наличии, по порядку", () => {
    expect(getInStockSizes(base)).toEqual(["M", "L"]);
  });

  it("возвращает все размеры модели, включая распроданные", () => {
    expect(getAllSizes(base)).toEqual(["M", "L", "XL"]);
  });

  it("возвращает только цвета, у которых есть размеры в наличии", () => {
    expect(getInStockColors(base)).toEqual(["чёрный"]);
  });

  it("сортирует буквенные размеры по смыслу, а не по алфавиту", () => {
    expect(["XL", "S", "XXL", "M", "XS", "L"].sort(compareSizes)).toEqual([
      "XS",
      "S",
      "M",
      "L",
      "XL",
      "XXL",
    ]);
  });

  it("сортирует числовые размеры как числа", () => {
    expect(["32", "28", "100", "30"].sort(compareSizes)).toEqual(["28", "30", "32", "100"]);
  });
});

describe("isPurchasable", () => {
  it("истина для active с хотя бы одним размером в наличии", () => {
    expect(isPurchasable(base)).toBe(true);
  });

  it("ложь для active без единого размера в наличии", () => {
    expect(isPurchasable({ status: "active", variants: [variant("M", "x", false)] })).toBe(false);
  });

  it("ложь для sold_out и hidden даже при наличии вариантов", () => {
    expect(isPurchasable({ ...base, status: "sold_out" })).toBe(false);
    expect(isPurchasable({ ...base, status: "hidden" })).toBe(false);
  });
});

describe("hasLastSize", () => {
  it("истина, если в наличии ровно один размер (даже в нескольких цветах)", () => {
    expect(
      hasLastSize({
        status: "active",
        variants: [variant("32", "индиго", true), variant("32", "чёрный", true)],
      }),
    ).toBe(true);
  });

  it("ложь, если размеров в наличии больше одного или ни одного", () => {
    expect(hasLastSize(base)).toBe(false);
    expect(hasLastSize({ status: "active", variants: [variant("M", "x", false)] })).toBe(false);
  });
});

describe("скидки", () => {
  it("считает процент и округляет", () => {
    expect(getDiscountPercent({ price: 17900, oldPrice: 22400 })).toBe(20);
    expect(getDiscountPercent({ price: 8500, oldPrice: 10900 })).toBe(22);
  });

  it("возвращает 0 без oldPrice или если он не выше цены", () => {
    expect(getDiscountPercent({ price: 1000 })).toBe(0);
    expect(getDiscountPercent({ price: 1000, oldPrice: 1000 })).toBe(0);
    expect(getDiscountPercent({ price: 1000, oldPrice: 900 })).toBe(0);
    expect(isDiscounted({ price: 1000, oldPrice: 900 })).toBe(false);
    expect(isDiscounted({ price: 900, oldPrice: 1000 })).toBe(true);
  });
});

describe("isNewProduct", () => {
  const added = (days: number) => ({ createdAt: new Date(2026, 10, 10 - days, 9).toISOString() });

  it("новинка в пределах 14 дней", () => {
    expect(isNewProduct(added(0), NOW)).toBe(true);
    expect(isNewProduct(added(14), NOW)).toBe(true);
  });

  it("не новинка позже 14 дней или с датой из будущего", () => {
    expect(isNewProduct(added(15), NOW)).toBe(false);
    expect(isNewProduct(added(-3), NOW)).toBe(false);
  });
});

describe("isStale", () => {
  const updated = (days: number) => ({ updatedAt: new Date(2026, 10, 10 - days, 9).toISOString() });

  it("данные свежие до 14 дней включительно", () => {
    expect(isStale(updated(0), NOW)).toBe(false);
    expect(isStale(updated(14), NOW)).toBe(false);
  });

  it("старше 14 дней — устарели", () => {
    expect(isStale(updated(15), NOW)).toBe(true);
    expect(isStale(updated(60), NOW)).toBe(true);
  });
});
