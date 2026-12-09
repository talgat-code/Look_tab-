import { ru } from "@/content/ru";
import { formatNumber, formatPrice } from "@/lib/format-price";
import type { PriceRange } from "@/types";

/** Быстрые ценовые диапазоны фильтра, ₸. Границы включительно. */
export const PRICE_RANGES: readonly PriceRange[] = [
  { max: 10_000 },
  { min: 10_000, max: 20_000 },
  { min: 20_000, max: 40_000 },
  { min: 40_000 },
];

export interface PriceRangeOption extends PriceRange {
  label: string;
  count: number;
}

const t = ru.catalogPage.priceRanges;

export function priceRangeLabel({ min, max }: PriceRange): string {
  if (min !== undefined && max !== undefined) {
    return t.between(formatNumber(min), formatPrice(max));
  }
  if (max !== undefined) return t.upTo(formatPrice(max));
  return t.from(formatPrice(min ?? 0));
}

/** Диапазоны с подписями и счётчиками из facets.priceRanges (тот же порядок). */
export function priceRangeOptions(counts: readonly number[]): PriceRangeOption[] {
  return PRICE_RANGES.map((range, index) => ({
    ...range,
    label: priceRangeLabel(range),
    count: counts[index] ?? 0,
  }));
}
