import type {
  CatalogFacets,
  Category,
  Color,
  Paginated,
  ProductQuery,
  PriceRange,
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

export type { CatalogFacets, FacetOption, PriceRange, SizeFacetGroup } from "@/types";

export interface FacetsScope {
  /** Считать только товары магазинов этого города. */
  city?: string;
}

export interface LookupOptions {
  /**
   * Вернуть и недоступные товары (sold_out, hidden, active без размеров).
   * Нужно странице товара («Нет в наличии») и избранному. Решение, что показывать
   * для hidden, принимает вызывающий код: репозиторий отдаёт данные как есть.
   */
  includeUnavailable?: boolean;
}

export interface ProductRepository {
  /**
   * Каталог. Всегда возвращает только доступные товары (status = active и есть
   * хотя бы один размер в наличии): проданное и скрытое в выдачу не попадает.
   */
  list(query?: ProductQuery): Promise<Paginated<ProductWithStore>>;
  /** Карточка товара. null, если товара нет (или он недоступен и includeUnavailable не задан). */
  getBySlug(slug: string, options?: LookupOptions): Promise<ProductWithStore | null>;
  /** Для избранного: порядок как в `ids`, неизвестные id пропускаются. */
  listByIds(ids: readonly string[], options?: LookupOptions): Promise<ProductWithStore[]>;
  /**
   * Похожие вещи: общий стиль, другой магазин, только доступные. Чем больше общих
   * подборок, тем выше; при равенстве новее выше.
   */
  listSimilar(productId: string, limit?: number): Promise<ProductWithStore[]>;
  /** Сколько доступных товаров у каждого магазина (по id); магазинов без товаров в ответе нет. */
  countByStore(scope?: FacetsScope): Promise<Record<string, number>>;
  /** Сколько доступных товаров в каждой подборке (по slug); подборки без товаров дают 0. */
  countByStyle(scope?: FacetsScope): Promise<Record<string, number>>;
  /** Значения фильтров со счётчиками для текущего запроса (page и sort игнорируются). */
  getFacets(query?: ProductQuery, priceRanges?: readonly PriceRange[]): Promise<CatalogFacets>;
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

export interface ColorRepository {
  list(): Promise<Color[]>;
}

export interface CategoryRepository {
  list(): Promise<Category[]>;
  getBySlug(slug: string): Promise<Category | null>;
}
