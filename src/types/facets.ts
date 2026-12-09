import type { SizeSystem } from "./catalog-dictionaries";

/** Значение фильтра и сколько товаров останется, если его выбрать. */
export interface FacetOption {
  /** То, что пишется в адрес: slug или размер. */
  value: string;
  /** Подпись: название категории, магазина, цвета. Для пола и размеров равна value. */
  label: string;
  count: number;
  /** Только у цветов: оттенок свотча. */
  hex?: string;
}

export interface SizeFacetGroup {
  system: SizeSystem;
  options: FacetOption[];
}

/**
 * Значения фильтров со счётчиками. Счётчик измерения считается по остальным условиям
 * запроса без самого этого измерения: так видно, сколько вещей даст другой выбор.
 * Значение с нулём остаётся в списке (его показывают неактивным), если оно выбрано
 * или встречается среди доступных товаров города.
 */
export interface CatalogFacets {
  genders: FacetOption[];
  categories: FacetOption[];
  /** Размеры по сеткам в порядке SIZE_SYSTEM_ORDER; пустые сетки не возвращаются. */
  sizes: SizeFacetGroup[];
  colors: FacetOption[];
  styles: FacetOption[];
  stores: FacetOption[];
  /** Сколько вещей даст каждый флажок вместе с остальными условиями. */
  flags: { sale: number; last: number; new: number };
  /** Сколько вещей в каждом ценовом диапазоне (порядок как в запросе). */
  priceRanges: number[];
  /** Границы цены без учёта ценовых условий; null, если товаров нет. */
  priceMin: number | null;
  priceMax: number | null;
}

/** Ценовой диапазон для быстрых кнопок фильтра; границы включительно. */
export interface PriceRange {
  min?: number;
  max?: number;
}
