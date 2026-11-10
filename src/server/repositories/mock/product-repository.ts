import {
  compareSizes,
  getInStockSizes,
  hasLastSize,
  isDiscounted,
  isNewProduct,
  isPurchasable,
} from "@/lib/product";
import type {
  Category,
  Paginated,
  Product,
  ProductQuery,
  ProductWithStore,
  Store,
  StyleCollection,
} from "@/types";
import type { CatalogFacets, FacetsScope, ProductRepository } from "../types";
import { matchesText } from "./search";

export const DEFAULT_PAGE_SIZE = 12;
export const MAX_PAGE_SIZE = 60;

interface MockProductData {
  products: readonly Product[];
  stores: readonly Store[];
  categories: readonly Category[];
  collections: readonly StyleCollection[];
  /** Источник «текущего момента» — подменяется в тестах. */
  now?: () => Date;
}

export function createMockProductRepository(data: MockProductData): ProductRepository {
  const now = data.now ?? (() => new Date());
  const storesById = new Map(data.stores.map((store) => [store.id, store]));
  const categoryTitles = new Map(data.categories.map((c) => [c.slug, c.title]));
  const collectionTitles = new Map(data.collections.map((c) => [c.slug, c.title]));

  /** Только доступные товары, с магазином. Товар без магазина — битые данные, пропускаем. */
  function available(): ProductWithStore[] {
    return data.products.flatMap((product) => {
      const store = storesById.get(product.storeId);
      return store && isPurchasable(product) ? [{ ...product, store }] : [];
    });
  }

  function searchableText(item: ProductWithStore): string {
    return [
      item.title,
      item.description,
      item.store.name,
      categoryTitles.get(item.category) ?? "",
      ...item.styles.map((slug) => collectionTitles.get(slug) ?? ""),
      ...item.variants.filter((v) => v.inStock).map((v) => v.color),
    ].join(" ");
  }

  function matches(item: ProductWithStore, query: ProductQuery, at: Date): boolean {
    if (query.text && !matchesText(searchableText(item), query.text)) return false;
    if (query.city && item.store.city !== query.city) return false;
    if (query.storeId && item.storeId !== query.storeId) return false;
    if (query.category && item.category !== query.category) return false;
    if (query.sizes?.length) {
      const inStock = getInStockSizes(item);
      if (!query.sizes.some((size) => inStock.includes(size))) return false;
    }
    if (query.styles?.length && !query.styles.some((slug) => item.styles.includes(slug))) {
      return false;
    }
    if (query.priceMin !== undefined && item.price < query.priceMin) return false;
    if (query.priceMax !== undefined && item.price > query.priceMax) return false;
    if (query.onlyDiscounted && !isDiscounted(item)) return false;
    if (query.onlyLastSize && !hasLastSize(item)) return false;
    if (query.onlyNew && !isNewProduct(item, at)) return false;
    return true;
  }

  const byNewest = (a: Product, b: Product) =>
    b.createdAt.localeCompare(a.createdAt) ||
    b.updatedAt.localeCompare(a.updatedAt) ||
    a.id.localeCompare(b.id);

  function sort(items: ProductWithStore[], by: ProductQuery["sort"]): ProductWithStore[] {
    const copy = [...items];
    switch (by) {
      case "price_asc":
        return copy.sort((a, b) => a.price - b.price || byNewest(a, b));
      case "price_desc":
        return copy.sort((a, b) => b.price - a.price || byNewest(a, b));
      case "newest":
      default:
        return copy.sort(byNewest);
    }
  }

  return {
    async list(query = {}): Promise<Paginated<ProductWithStore>> {
      const at = now();
      const filtered = sort(
        available().filter((item) => matches(item, query, at)),
        query.sort,
      );

      const pageSize = Math.min(
        Math.max(Math.trunc(query.pageSize ?? DEFAULT_PAGE_SIZE), 1),
        MAX_PAGE_SIZE,
      );
      const pageCount = Math.max(Math.ceil(filtered.length / pageSize), 1);
      const page = Math.min(Math.max(Math.trunc(query.page ?? 1), 1), pageCount);

      return {
        items: filtered.slice((page - 1) * pageSize, page * pageSize),
        total: filtered.length,
        page,
        pageSize,
        pageCount,
      };
    },

    async getBySlug(slug) {
      return available().find((item) => item.slug === slug) ?? null;
    },

    async listByIds(ids) {
      const byId = new Map(available().map((item) => [item.id, item]));
      return ids.flatMap((id) => {
        const item = byId.get(id);
        return item ? [item] : [];
      });
    },

    async getFacets(scope: FacetsScope = {}): Promise<CatalogFacets> {
      const items = available().filter((item) => !scope.city || item.store.city === scope.city);
      const sizes = [...new Set(items.flatMap((item) => getInStockSizes(item)))].sort(compareSizes);
      const prices = items.map((item) => item.price);
      return {
        sizes,
        priceMin: prices.length ? Math.min(...prices) : null,
        priceMax: prices.length ? Math.max(...prices) : null,
      };
    },
  };
}
