import { describe, expect, it } from "vitest";
import { normalizeInstagramHandle } from "./instagram";

describe("normalizeInstagramHandle", () => {
  it.each([
    ["basis.almaty", "basis.almaty"],
    ["@basis.almaty", "basis.almaty"],
    ["  @Basis_Almaty  ", "Basis_Almaty"],
    ["https://instagram.com/basis.almaty", "basis.almaty"],
    ["https://www.instagram.com/basis.almaty/?hl=ru", "basis.almaty"],
    ["instagram.com/basis.almaty", "basis.almaty"],
  ])("«%s» → %s", (input, expected) => {
    expect(normalizeInstagramHandle(input)).toBe(expected);
  });

  it("пустое поле — undefined", () => {
    expect(normalizeInstagramHandle("")).toBeUndefined();
    expect(normalizeInstagramHandle("   ")).toBeUndefined();
  });

  it.each([
    "два слова",
    "basis almaty",
    "basis!almaty",
    "магазин",
    "a".repeat(31),
    "https://example.com/basis",
    "@",
  ])("«%s» — не профиль (null)", (input) => {
    expect(normalizeInstagramHandle(input)).toBeNull();
  });
});
