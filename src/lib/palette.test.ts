import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { AA_TEXT, AA_UI, colorOf, contrastRatio, palette } from "./palette";

const css = readFileSync(new URL("../app/globals.css", import.meta.url), "utf8");

describe("палитра совпадает с токенами в globals.css", () => {
  it.each(palette)("--color-$token = $hex", ({ token, hex }) => {
    const match = new RegExp(`--color-${token}:\\s*(#[0-9a-fA-F]{6})`).exec(css);
    expect(match?.[1]?.toLowerCase()).toBe(hex);
  });
});

describe("contrastRatio", () => {
  it("чёрное на белом = 21, одинаковые цвета = 1", () => {
    expect(contrastRatio("#000000", "#ffffff")).toBeCloseTo(21, 5);
    expect(contrastRatio("#336699", "#336699")).toBeCloseTo(1, 5);
  });

  it("не зависит от порядка аргументов", () => {
    expect(contrastRatio("#14130f", "#f3efe8")).toBe(contrastRatio("#f3efe8", "#14130f"));
  });
});

describe("контраст WCAG AA", () => {
  const backgrounds = ["paper", "paper-deep", "surface"] as const;

  describe.each(backgrounds)("на фоне %s", (bg) => {
    it.each(["ink", "muted", "brand", "danger"] as const)("текст %s ≥ 4.5", (token) => {
      expect(contrastRatio(colorOf(token), colorOf(bg))).toBeGreaterThanOrEqual(AA_TEXT);
    });

    it("границы полей и кнопок line-strong ≥ 3 (WCAG 1.4.11)", () => {
      expect(contrastRatio(colorOf("line-strong"), colorOf(bg))).toBeGreaterThanOrEqual(AA_UI);
    });

    it("точка «наличие подтверждено» ok ≥ 3", () => {
      expect(contrastRatio(colorOf("ok"), colorOf(bg))).toBeGreaterThanOrEqual(AA_UI);
    });
  });

  it.each(["brand", "brand-deep", "night"] as const)(
    "текст on-brand на заливке %s ≥ 4.5",
    (token) => {
      expect(contrastRatio(colorOf("on-brand"), colorOf(token))).toBeGreaterThanOrEqual(AA_TEXT);
    },
  );

  it("второстепенный текст night-muted на night ≥ 4.5", () => {
    expect(contrastRatio(colorOf("night-muted"), colorOf("night"))).toBeGreaterThanOrEqual(AA_TEXT);
  });

  it("скидка: sale на sale-soft ≥ 4.5", () => {
    expect(contrastRatio(colorOf("sale"), colorOf("sale-soft"))).toBeGreaterThanOrEqual(AA_TEXT);
  });

  it("выбранное: brand на brand-soft ≥ 4.5", () => {
    expect(contrastRatio(colorOf("brand"), colorOf("brand-soft"))).toBeGreaterThanOrEqual(AA_TEXT);
  });
});
