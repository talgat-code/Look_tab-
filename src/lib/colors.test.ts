import { describe, expect, it } from "vitest";
import { UNKNOWN_COLOR_HEX, isLightColor } from "./colors";

describe("isLightColor", () => {
  it("белый и молочный светлые, чёрный и синий нет", () => {
    expect(isLightColor("#f8f7f3")).toBe(true);
    expect(isLightColor("#efe6d5")).toBe(true);
    expect(isLightColor("#1c1b1a")).toBe(false);
    expect(isLightColor("#2c4a8a")).toBe(false);
  });

  it("нейтральный цвет для неизвестных — не светлый, обводка не нужна", () => {
    expect(isLightColor(UNKNOWN_COLOR_HEX)).toBe(false);
  });
});
