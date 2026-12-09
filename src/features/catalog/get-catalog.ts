import { siteConfig } from "@/config/site";
import { parseProductQuery } from "@/lib/url-state";
import { productRepository } from "@/server/repositories";
import type { CatalogFacets, Paginated, ProductQuery, ProductWithStore } from "@/types";
import { PRICE_RANGES } from "./price-ranges";

export const CATALOG_PAGE_SIZE = 12;

export interface CatalogResult {
  /** Условия из адреса: то, что выбрал пользователь. Из них строятся ссылки. */
  urlQuery: ProductQuery;
  /** Условия запроса к репозиторию: адрес + город и размер страницы по умолчанию. */
  query: ProductQuery;
  result: Paginated<ProductWithStore>;
}

type RawParams = Record<string, string | string[] | undefined>;

/** Условия запроса по готовому `urlQuery`: подставляет город и размер страницы. */
export function withCatalogDefaults(
  urlQuery: ProductQuery,
  overrides: Partial<ProductQuery> = {},
): ProductQuery {
  return {
    city: siteConfig.defaultCity,
    pageSize: CATALOG_PAGE_SIZE,
    ...urlQuery,
    ...overrides,
  };
}

/**
 * Каталог по готовым условиям. Страницы каталога/подборок вызывают эту функцию
 * (после разбора адреса и нормализации строки поиска).
 */
export async function getCatalogFor(
  urlQuery: ProductQuery,
  overrides: Partial<ProductQuery> = {},
): Promise<CatalogResult> {
  const query = withCatalogDefaults(urlQuery, overrides);
  return { urlQuery, query, result: await productRepository.list(query) };
}

/** Каталог по адресу страницы: разбирает searchParams и запрашивает репозиторий. */
export async function getCatalog(
  searchParams: RawParams,
  overrides: Partial<ProductQuery> = {},
): Promise<CatalogResult> {
  return getCatalogFor(parseProductQuery(searchParams), overrides);
}

/** Значения фильтров со счётчиками для условий страницы (город по умолчанию подставляется). */
export async function getCatalogFacets(
  urlQuery: ProductQuery,
  overrides: Partial<ProductQuery> = {},
): Promise<CatalogFacets> {
  return productRepository.getFacets(withCatalogDefaults(urlQuery, overrides), PRICE_RANGES);
}

export interface CatalogCount {
  total: number;
  facets: CatalogFacets;
}

/**
 * Сколько вещей подходит под условия и счётчики фильтров для них: для мобильной шторки,
 * где выбор копится в черновике. `store` в параметрах — фиксированный магазин страницы.
 */
export async function countCatalog(searchParams: RawParams): Promise<CatalogCount> {
  const urlQuery = parseProductQuery(searchParams);
  const query = withCatalogDefaults(urlQuery, { page: 1, pageSize: 1 });
  const [list, facets] = await Promise.all([
    productRepository.list(query),
    getCatalogFacets(urlQuery),
  ]);
  return { total: list.total, facets };
}
