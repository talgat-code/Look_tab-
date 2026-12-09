import { describe, expect, it } from "vitest";
import { createStoredList } from "@/lib/stored-list";
import { MY_SIZE_KEY, parseMySizes } from "./my-size";

describe("parseMySizes", () => {
  it("оставляет только размеры из сеток, сортирует и убирает повторы", () => {
    expect(parseMySizes(JSON.stringify(["W30", "M", "hack", "M", 42, "38"]))).toEqual([
      "M",
      "38",
      "W30",
    ]);
  });

  it("мусор и пустое значение — пустой список", () => {
    expect(parseMySizes(null)).toEqual([]);
    expect(parseMySizes("{")).toEqual([]);
    expect(parseMySizes('"M"')).toEqual([]);
  });
});

describe("хранилище размеров", () => {
  it("пишет в localStorage и отдаёт стабильный снимок", () => {
    const data = new Map<string, string>();
    const list = createStoredList({
      key: MY_SIZE_KEY,
      parse: parseMySizes,
      storage: { getItem: (k) => data.get(k) ?? null, setItem: (k, v) => void data.set(k, v) },
    });
    list.write(["L", "S"]);
    expect(data.get(MY_SIZE_KEY)).toBe('["L","S"]');
    expect(list.getSnapshot()).toEqual(["S", "L"]);
    expect(list.getSnapshot()).toBe(list.getSnapshot());
    expect(list.getServerSnapshot()).toEqual([]);
  });
});
