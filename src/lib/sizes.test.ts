import { describe, expect, it } from "vitest";
import { SIZE_SYSTEMS, compareSizes, sameSize, sizeKey, sizeSystemOf, sortSizes } from "./sizes";

describe("SIZE_SYSTEMS", () => {
  it("сетки из задания", () => {
    expect(SIZE_SYSTEMS.letter).toEqual(["XS", "S", "M", "L", "XL", "XXL"]);
    expect(SIZE_SYSTEMS.ru).toEqual(["40", "42", "44", "46", "48", "50", "52", "54", "56"]);
    expect(SIZE_SYSTEMS.jeans[0]).toBe("W26");
    expect(SIZE_SYSTEMS.jeans.at(-1)).toBe("W38");
    expect(SIZE_SYSTEMS.shoes).toHaveLength(12);
  });

  it("каждая сетка уже отсортирована", () => {
    for (const sizes of Object.values(SIZE_SYSTEMS)) {
      expect([...sizes].sort(compareSizes)).toEqual(sizes);
    }
  });
});

describe("compareSizes", () => {
  it("буквы, затем числа, затем талия, затем прочее", () => {
    expect(sortSizes(["W30", "42", "XL", "S", "W28", "38", "one size", "M"])).toEqual([
      "S",
      "M",
      "XL",
      "38",
      "42",
      "W28",
      "W30",
      "one size",
    ]);
  });

  it("числа сравниваются как числа", () => {
    expect(["32", "28", "100", "30"].sort(compareSizes)).toEqual(["28", "30", "32", "100"]);
  });

  it("убирает повторы", () => {
    expect(sortSizes(["M", "M", "S"])).toEqual(["S", "M"]);
  });
});

describe("sameSize", () => {
  it("W32 и 32 — один размер, регистр не важен", () => {
    expect(sizeKey("w32")).toBe("32");
    expect(sameSize("32", "W32")).toBe(true);
    expect(sameSize("m", "M")).toBe(true);
    expect(sameSize("M", "L")).toBe(false);
  });
});

describe("sizeSystemOf", () => {
  it("однозначные размеры", () => {
    expect(sizeSystemOf("M")).toBe("letter");
    expect(sizeSystemOf("W30")).toBe("jeans");
    expect(sizeSystemOf("38")).toBe("shoes");
    expect(sizeSystemOf("48")).toBe("ru");
  });

  it("неоднозначные и неизвестные — null", () => {
    expect(sizeSystemOf("42")).toBeNull(); // и RU, и обувь
    expect(sizeSystemOf("XXXL")).toBeNull();
  });
});
