import { describe, expect, it } from "vitest";
import { isFavorite, parseFavorites, toggleFavorite } from "./favorites";

describe("избранное", () => {
  it("добавляет в начало и убирает повторным вызовом", () => {
    const added = toggleFavorite(["a", "b"], "c");
    expect(added).toEqual(["c", "a", "b"]);
    expect(toggleFavorite(added, "c")).toEqual(["a", "b"]);
  });

  it("не мутирует исходный массив", () => {
    const original = ["a"] as const;
    toggleFavorite(original, "b");
    expect(original).toEqual(["a"]);
  });

  it("isFavorite", () => {
    expect(isFavorite(["a"], "a")).toBe(true);
    expect(isFavorite(["a"], "b")).toBe(false);
  });

  it("parseFavorites устойчив к повреждённым данным", () => {
    expect(parseFavorites(null)).toEqual([]);
    expect(parseFavorites("{not json")).toEqual([]);
    expect(parseFavorites('{"a":1}')).toEqual([]);
    expect(parseFavorites('["a", 5, null, "a", "b"]')).toEqual(["a", "b"]);
  });
});
