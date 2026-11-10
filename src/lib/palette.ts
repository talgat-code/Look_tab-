/**
 * Палитра для витрины /design и проверки контраста.
 * Источник истины — токены в src/app/globals.css; palette.test.ts следит, чтобы значения совпадали.
 */
export const palette = [
  { token: "paper", hex: "#f3efe8" },
  { token: "paper-deep", hex: "#eae5db" },
  { token: "ink", hex: "#14130f" },
  { token: "muted", hex: "#66625a" },
  { token: "line", hex: "#d9d3c7" },
  { token: "line-strong", hex: "#857f72" },
  { token: "accent", hex: "#ba3820" },
  { token: "success", hex: "#2f5d3a" },
] as const;

export type PaletteToken = (typeof palette)[number]["token"];

export const colorOf = (token: PaletteToken): string =>
  palette.find((entry) => entry.token === token)!.hex;

function channel(value: number): number {
  const v = value / 255;
  return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
}

/** Относительная яркость по WCAG 2.x. */
export function luminance(hex: string): number {
  const match = /^#([0-9a-f]{6})$/i.exec(hex);
  if (!match) throw new Error(`Ожидался цвет #rrggbb, получено: ${hex}`);
  const n = parseInt(match[1]!, 16);
  return (
    0.2126 * channel((n >> 16) & 255) + 0.7152 * channel((n >> 8) & 255) + 0.0722 * channel(n & 255)
  );
}

/** Контраст двух цветов, от 1 до 21. */
export function contrastRatio(a: string, b: string): number {
  const [light, dark] = [luminance(a), luminance(b)].sort((x, y) => y - x) as [number, number];
  return (light + 0.05) / (dark + 0.05);
}

export const AA_TEXT = 4.5;
export const AA_UI = 3;
