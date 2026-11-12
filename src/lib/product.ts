import type { Product, ProductVariant } from "@/types";
import { daysBetween } from "./format-date";

/** Сколько дней товар считается новинкой. */
export const NEW_PRODUCT_DAYS = 14;

/** Сколько дней данные магазина считаются свежими; дольше — просим уточнить наличие. */
export const STALE_AFTER_DAYS = 14;

/** Порядок буквенных размеров; числовые (талия) идут по возрастанию после них. */
const LETTER_ORDER = ["XXS", "XS", "S", "M", "L", "XL", "XXL", "XXXL"];

export function compareSizes(a: string, b: string): number {
  const ia = LETTER_ORDER.indexOf(a);
  const ib = LETTER_ORDER.indexOf(b);
  if (ia !== -1 && ib !== -1) return ia - ib;
  if (ia !== -1) return -1;
  if (ib !== -1) return 1;
  const na = Number(a);
  const nb = Number(b);
  if (!Number.isNaN(na) && !Number.isNaN(nb)) return na - nb;
  return a.localeCompare(b, "ru");
}

export function getInStockVariants(product: Pick<Product, "variants">): ProductVariant[] {
  return product.variants.filter((variant) => variant.inStock);
}

/** Уникальные размеры в наличии, по порядку. */
export function getInStockSizes(product: Pick<Product, "variants">): string[] {
  return [...new Set(getInStockVariants(product).map((v) => v.size))].sort(compareSizes);
}

/** Все размеры модели (в т. ч. распроданные) — для SizePicker. */
export function getAllSizes(product: Pick<Product, "variants">): string[] {
  return [...new Set(product.variants.map((v) => v.size))].sort(compareSizes);
}

export function getInStockColors(product: Pick<Product, "variants">): string[] {
  return [...new Set(getInStockVariants(product).map((v) => v.color))];
}

/** Статус «active» не гарантирует наличия: товар без единого размера не показываем. */
export function isPurchasable(product: Pick<Product, "status" | "variants">): boolean {
  return product.status === "active" && getInStockVariants(product).length > 0;
}

/** Осталась ровно одна размерная позиция (независимо от числа цветов). */
export function hasLastSize(product: Pick<Product, "status" | "variants">): boolean {
  return isPurchasable(product) && getInStockSizes(product).length === 1;
}

/** Скидка в процентах, округлённая; 0, если oldPrice нет или он не выше price. */
export function getDiscountPercent(product: Pick<Product, "price" | "oldPrice">): number {
  const { price, oldPrice } = product;
  if (oldPrice === undefined || oldPrice <= price) return 0;
  return Math.round(((oldPrice - price) / oldPrice) * 100);
}

export function isDiscounted(product: Pick<Product, "price" | "oldPrice">): boolean {
  return getDiscountPercent(product) > 0;
}

export function isNewProduct(product: Pick<Product, "createdAt">, now: Date = new Date()): boolean {
  const days = daysBetween(product.createdAt, now);
  return days >= 0 && days <= NEW_PRODUCT_DAYS;
}

/** Магазин давно не подтверждал наличие: на карточке показываем предупреждение. */
export function isStale(product: Pick<Product, "updatedAt">, now: Date = new Date()): boolean {
  return daysBetween(product.updatedAt, now) > STALE_AFTER_DAYS;
}
