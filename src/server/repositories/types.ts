import type {
  Category,
  Paginated,
  ProductQuery,
  ProductWithStore,
  Store,
  StyleCollection,
} from "@/types";

/**
 * Контракты доступа к данным. Страницы и features зависят только от них.
 * Чтобы перейти на PostgreSQL + Prisma, достаточно написать реализации этих
 * интерфейсов и поменять подключение в ./index.ts (см. docs/ARCHITECTURE.md).
 *
 * Все методы асинхронные, даже у моков: так вызывающий код не меняется при смене источника.
 */

export interface CatalogFacets {
  /** Размеры, реально имеющиеся в наличии, по порядку. */
  sizes: string[];
  /** Границы цены среди доступных товаров; null, если товаров нет. */
  priceMin: number | null;
  priceMax: number | null;
}

export interface FacetsScope {
  /** Считать фасеты только для товаров магазинов этого города. */
  city?: string;
}

export interface ProductRepository {
  /**
   * Каталог. Всегда возвращает только доступные товары (status = active и есть
   * хотя бы один размер в наличии): проданное и скрытое в выдачу не попадает.
   */
  list(query?: ProductQuery): Promise<Paginated<ProductWithStore>>;
  /** Карточка товара. null, если товара нет или он недоступен. */
  getBySlug(slug: string): Promise<ProductWithStore | null>;
  /** Для избранного: порядок как в `ids`, недоступные товары пропускаются. */
  listByIds(ids: readonly string[]): Promise<ProductWithStore[]>;
  getFacets(scope?: FacetsScope): Promise<CatalogFacets>;
}

export interface StoreRepository {
  list(filter?: { city?: string }): Promise<Store[]>;
  getBySlug(slug: string): Promise<Store | null>;
  getById(id: string): Promise<Store | null>;
}

export interface CollectionRepository {
  list(): Promise<StyleCollection[]>;
  getBySlug(slug: string): Promise<StyleCollection | null>;
}

export interface CategoryRepository {
  list(): Promise<Category[]>;
  getBySlug(slug: string): Promise<Category | null>;
}
