import {
  compareSizes,
  getDiscountPercent,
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
  ProductImage,
  ProductQuery,
  ProductWithStore,
  Store,
  StyleCollection,
} from "@/types";
import type { CatalogFacets, FacetsScope, ProductRepository } from "../types";
import { matchesText } from "./search";

export const DEFAULT_PAGE_SIZE = 12;
export const MAX_PAGE_SIZE = 60;
export const DEFAULT_SIMILAR_LIMIT = 4;

interface MockProductData {
  products: readonly Product[];
  stores: readonly Store[];
  categories: readonly Category[];
  collections: readonly StyleCollection[];
  /** Источник «текущего момента» — подменяется в тестах. */
  now?: () => Date;
  /** Подменяет images товара (например, фото из public/images/products). */
  resolveImages?: (product: Product) => ProductImage[];
}

export function createMockProductRepository(data: MockProductData): ProductRepository {
  const now = data.now ?? (() => new Date());
  const storesById = new Map(data.stores.map((store) => [store.id, store]));
  const categoryTitles = new Map(data.categories.map((c) => [c.slug, c.title]));
  const collectionTitles = new Map(data.collections.map((c) => [c.slug, c.title]));

  /** Все товары с магазином и фото. Товар без магазина — битые данные, пропускаем. */
  function everything(): ProductWithStore[] {
    return data.products.flatMap((product) => {
      const store = storesById.get(product.storeId);
      if (!store) return [];
      const images = data.resolveImages ? data.resolveImages(product) : product.images;
      return [{ ...product, images, store }];
    });
  }

  const available = () => everything().filter((item) => isPurchasable(item));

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
      case "discount":
        return copy.sort((a, b) => getDiscountPercent(b) - getDiscountPercent(a) || byNewest(a, b));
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

    async getBySlug(slug, options = {}) {
      const pool = options.includeUnavailable ? everything() : available();
      return pool.find((item) => item.slug === slug) ?? null;
    },

    async listByIds(ids, options = {}) {
      const pool = options.includeUnavailable ? everything() : available();
      const byId = new Map(pool.map((item) => [item.id, item]));
      return ids.flatMap((id) => {
        const item = byId.get(id);
        return item ? [item] : [];
      });
    },

    async listSimilar(productId, limit = DEFAULT_SIMILAR_LIMIT) {
      const base = everything().find((item) => item.id === productId);
      if (!base || base.styles.length === 0) return [];
      return available()
        .filter((item) => item.id !== base.id && item.storeId !== base.storeId)
        .map((item) => ({
          item,
          shared: item.styles.filter((slug) => base.styles.includes(slug)).length,
        }))
        .filter(({ shared }) => shared > 0)
        .sort((a, b) => b.shared - a.shared || byNewest(a.item, b.item))
        .slice(0, Math.max(limit, 0))
        .map(({ item }) => item);
    },

    async countByStore(scope: FacetsScope = {}) {
      const counts: Record<string, number> = {};
      for (const item of available()) {
        if (scope.city && item.store.city !== scope.city) continue;
        counts[item.storeId] = (counts[item.storeId] ?? 0) + 1;
      }
      return counts;
    },

    async countByStyle(scope: FacetsScope = {}) {
      const items = available().filter((item) => !scope.city || item.store.city === scope.city);
      return Object.fromEntries(
        data.collections.map((collection) => [
          collection.slug,
          items.filter((item) => item.styles.includes(collection.slug)).length,
        ]),
      );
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
