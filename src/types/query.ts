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
