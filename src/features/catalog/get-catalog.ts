import { siteConfig } from "@/config/site";
import { parseProductQuery } from "@/lib/url-state";
import { productRepository } from "@/server/repositories";
import type { Paginated, ProductQuery, ProductWithStore } from "@/types";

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

/** Сколько вещей подходит под условия: для кнопки «Показать N» в мобильных фильтрах. */
export async function countCatalog(searchParams: RawParams): Promise<number> {
  const query = withCatalogDefaults(parseProductQuery(searchParams), { page: 1, pageSize: 1 });
  return (await productRepository.list(query)).total;
}
