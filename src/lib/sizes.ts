import type { SizeSystem } from "@/types";

const range = (from: number, to: number, step = 1, prefix = ""): string[] =>
  Array.from(
    { length: Math.floor((to - from) / step) + 1 },
    (_, i) => `${prefix}${from + i * step}`,
  );

/** Все размеры каждой сетки по порядку. Значения — ровно то, что хранится в вариантах товара. */
export const SIZE_SYSTEMS: Readonly<Record<SizeSystem, readonly string[]>> = {
  letter: ["XS", "S", "M", "L", "XL", "XXL"],
  ru: range(40, 56, 2),
  jeans: range(26, 38, 1, "W"),
  shoes: range(35, 46),
};

/** Порядок сеток в фильтре и при сортировке смешанного списка. */
export const SIZE_SYSTEM_ORDER: readonly SizeSystem[] = ["letter", "ru", "jeans", "shoes"];

/** Буквенные размеры, которые встречаются у магазинов шире основной сетки. */
const LETTER_ORDER = ["XXS", "XS", "S", "M", "L", "XL", "XXL", "XXXL"];

/**
 * Ключ сравнения: «W32» и «32» — один и тот же размер по талии. Так строка поиска
 * «джинсы размер 32» находит джинсы с размером W32.
 */
export function sizeKey(size: string): string {
  const trimmed = size.trim().toUpperCase();
  return /^W\d{2}$/.test(trimmed) ? trimmed.slice(1) : trimmed;
}

/** Совпадает ли размер из фильтра с размером товара. */
export const sameSize = (a: string, b: string): boolean => sizeKey(a) === sizeKey(b);

function rank(size: string): [group: number, value: number] {
  const letter = LETTER_ORDER.indexOf(size.toUpperCase());
  if (letter !== -1) return [0, letter];
  const waist = /^W(\d{2})$/i.exec(size);
  if (waist) return [2, Number(waist[1])];
  const n = Number(size);
  if (Number.isFinite(n) && size.trim() !== "") return [1, n];
  return [3, 0];
}

/**
 * Порядок размеров: буквенные (XS→XXL), затем числовые по возрастанию (RU и обувь),
 * затем джинсовые W, затем всё остальное по алфавиту.
 */
export function compareSizes(a: string, b: string): number {
  const [ga, va] = rank(a);
  const [gb, vb] = rank(b);
  if (ga !== gb) return ga - gb;
  if (va !== vb) return va - vb;
  return a.localeCompare(b, "ru");
}

export const sortSizes = (sizes: Iterable<string>): string[] =>
  [...new Set(sizes)].sort(compareSizes);

/** К какой сетке относится размер, если это однозначно (RU 40–46 и обувь пересекаются). */
export function sizeSystemOf(size: string): SizeSystem | null {
  const systems = SIZE_SYSTEM_ORDER.filter((system) => SIZE_SYSTEMS[system].includes(size));
  return systems.length === 1 ? systems[0]! : null;
}
