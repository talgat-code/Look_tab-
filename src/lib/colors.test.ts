import { describe, expect, it } from "vitest";
import { UNKNOWN_COLOR_HEX, colorHex, isLightColor } from "./colors";

describe("colorHex", () => {
  it("знает цвета из каталога, регистр и пробелы не важны", () => {
    expect(colorHex("чёрный")).toBe("#1c1b1a");
    expect(colorHex(" Тёмно-серый ")).toBe("#56575a");
  });

  it("неизвестный цвет — нейтральный", () => {
    expect(colorHex("фуксия")).toBe(UNKNOWN_COLOR_HEX);
  });
});

describe("isLightColor", () => {
  it("белый и молочный светлые, чёрный и синий нет", () => {
    expect(isLightColor(colorHex("белый"))).toBe(true);
    expect(isLightColor(colorHex("молочный"))).toBe(true);
    expect(isLightColor(colorHex("чёрный"))).toBe(false);
    expect(isLightColor(colorHex("синий"))).toBe(false);
  });
});
