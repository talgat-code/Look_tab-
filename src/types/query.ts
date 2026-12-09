import type { GenderFilter } from "./catalog-dictionaries";

export type ProductSort = "newest" | "price_asc" | "price_desc" | "discount";

export interface ProductQuery {
  /** Поиск по названию, описанию, магазину, категории и подборкам. */
  text?: string;
  /** City.slug (город магазина). */
  city?: string;
  /** Товар подходит, если есть в наличии хотя бы один из этих размеров. */
  sizes?: string[];
  priceMin?: number;
  priceMax?: number;
  /** StyleCollection.slug; подходит товар хотя бы из одной подборки. */
  styles?: string[];
  category?: string;
  /** Женщинам / мужчинам; унисекс подходит к обоим. */
  gender?: GenderFilter;
  /** Color.slug; подходит товар, у которого в наличии хотя бы один из цветов. */
  colors?: string[];
  /** Store.slug; подходит товар хотя бы одного из магазинов. */
  stores?: string[];
  /** Внутренний фильтр по id магазина (страница магазина и т. п.), в адрес не попадает. */
  storeId?: string;
  onlyDiscounted?: boolean;
  /** Только товары, где осталась одна доступная размерная позиция. */
  onlyLastSize?: boolean;
  onlyNew?: boolean;
  sort?: ProductSort;
  /** С 1. */
  page?: number;
  pageSize?: number;
}

export interface Paginated<T> {
  items: T[];
  total: number;
  page: number;
  pageSize: number;
  pageCount: number;
}
