/**
 * Палитра для витрины /design и проверки контраста.
 * Источник истины — токены в src/app/globals.css; palette.test.ts следит, чтобы значения совпадали.
 */
export const palette = [
  { token: "paper", hex: "#f7f4ee" },
  { token: "paper-deep", hex: "#eee9df" },
  { token: "surface", hex: "#ffffff" },
  { token: "ink", hex: "#1c1b18" },
  { token: "muted", hex: "#67635b" },
  { token: "line", hex: "#e4ded3" },
  { token: "line-strong", hex: "#878175" },
  { token: "brand", hex: "#165636" },
  { token: "brand-deep", hex: "#0e3e26" },
  { token: "brand-soft", hex: "#e2ece5" },
  { token: "on-brand", hex: "#ffffff" },
  { token: "ok", hex: "#2f8f5b" },
  { token: "sale", hex: "#b42318" },
  { token: "sale-soft", hex: "#fde7e4" },
  { token: "danger", hex: "#b42318" },
  { token: "night", hex: "#1f2622" },
  { token: "night-muted", hex: "#c9cfc9" },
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
