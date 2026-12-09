import type { ProductImage, ProductVariant } from "@/types";

const DAY_MS = 24 * 60 * 60 * 1000;
/** Моки «живут» относительно момента загрузки модуля, чтобы даты оставались свежими. */
const NOW = Date.now();

export const daysAgo = (days: number): string => new Date(NOW - days * DAY_MS).toISOString();

/**
 * Собирает варианты: для каждого цвета перечислены размеры В НАЛИЧИИ,
 * остальные размеры из `allSizes` создаются как inStock: false.
 */
export function buildVariants(
  allSizes: readonly string[],
  stockByColor: Record<string, readonly string[]>,
): ProductVariant[] {
  return Object.entries(stockByColor).flatMap(([color, inStockSizes]) =>
    allSizes.map((size) => ({ size, color, inStock: inStockSizes.includes(size) })),
  );
}

export function buildImages(title: string, color: string): ProductImage[] {
  return [
    { src: null, alt: `${title}, вид спереди`, caption: `${color} · спереди` },
    { src: null, alt: `${title}, вид сзади`, caption: `${color} · сзади` },
  ];
}

export const LETTER_SIZES = ["XS", "S", "M", "L", "XL"] as const;
export const LETTER_SIZES_XXL = ["S", "M", "L", "XL", "XXL"] as const;
export const WAIST_SIZES = ["W28", "W30", "W32", "W34", "W36"] as const;
export const RU_SIZES = ["46", "48", "50", "52", "54"] as const;
export const SHOE_SIZES = ["36", "37", "38", "39", "40", "41", "42", "43", "44"] as const;
