import { siteConfig } from "@/config/site";
import { parseProductQuery } from "@/lib/url-state";
import { productRepository } from "@/server/repositories";
import type { Paginated, ProductQuery, ProductWithStore } from "@/types";

export const CATALOG_PAGE_SIZE = 12;

export interface CatalogResult {
  query: ProductQuery;
  result: Paginated<ProductWithStore>;
}

/**
 * Каталог по адресу страницы: разбирает searchParams, подставляет город по умолчанию
 * и размер страницы, запрашивает репозиторий. Страницы каталога/подборок/магазина
 * (этапы 3–5) вызывают только эту функцию.
 */
export async function getCatalog(
  searchParams: Record<string, string | string[] | undefined>,
  overrides: Partial<ProductQuery> = {},
): Promise<CatalogResult> {
  const parsed = parseProductQuery(searchParams);
  const query: ProductQuery = {
    city: siteConfig.defaultCity,
    pageSize: CATALOG_PAGE_SIZE,
    ...parsed,
    ...overrides,
  };
  return { query, result: await productRepository.list(query) };
}
