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
  const paper = colorOf("paper");
  const paperDeep = colorOf("paper-deep");

  it.each(["ink", "muted", "accent", "success"] as const)(
    "текст %s читается на paper (≥ 4.5)",
    (token) => {
      expect(contrastRatio(colorOf(token), paper)).toBeGreaterThanOrEqual(AA_TEXT);
    },
  );

  it.each(["ink", "muted", "accent"] as const)(
    "текст %s читается на paper-deep (≥ 4.5)",
    (token) => {
      expect(contrastRatio(colorOf(token), paperDeep)).toBeGreaterThanOrEqual(AA_TEXT);
    },
  );

  it.each(["accent", "success", "ink"] as const)(
    "текст paper читается на заливке %s (≥ 4.5)",
    (token) => {
      expect(contrastRatio(paper, colorOf(token))).toBeGreaterThanOrEqual(AA_TEXT);
    },
  );

  it("границы полей и кнопок различимы (≥ 3, WCAG 1.4.11)", () => {
    expect(contrastRatio(colorOf("line-strong"), paper)).toBeGreaterThanOrEqual(AA_UI);
  });
});
