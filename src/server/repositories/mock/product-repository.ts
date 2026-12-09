import { UNKNOWN_COLOR_HEX } from "@/lib/colors";
import {
  getDiscountPercent,
  getInStockSizes,
  getInStockVariants,
  hasLastSize,
  isDiscounted,
  isNewProduct,
  isPurchasable,
} from "@/lib/product";
import { SIZE_SYSTEM_ORDER, sameSize, sizeSystemOf, sortSizes } from "@/lib/sizes";
import type {
  Category,
  Color,
  Paginated,
  Product,
  ProductImage,
  ProductQuery,
  ProductWithStore,
  SizeSystem,
  Store,
  StyleCollection,
} from "@/types";
import type {
  CatalogFacets,
  FacetOption,
  FacetsScope,
  PriceRange,
  ProductRepository,
  SizeFacetGroup,
} from "../types";
import { matchesText } from "./search";

export const DEFAULT_PAGE_SIZE = 12;
export const MAX_PAGE_SIZE = 60;
export const DEFAULT_SIMILAR_LIMIT = 4;

interface MockProductData {
  products: readonly Product[];
  stores: readonly Store[];
  categories: readonly Category[];
  collections: readonly StyleCollection[];
  /** Справочник цветов; неизвестный slug показывается как есть с нейтральным оттенком. */
  colors?: readonly Color[];
  /** Источник «текущего момента» — подменяется в тестах. */
  now?: () => Date;
  /** Подменяет images товара (например, фото из public/images/products). */
  resolveImages?: (product: Product) => ProductImage[];
}

/** Измерения фильтра. Для счётчика измерения запрос применяется без него самого. */
type Dimension =
  | "text"
  | "city"
  | "storeId"
  | "stores"
  | "category"
  | "gender"
  | "sizes"
  | "colors"
  | "styles"
  | "price"
  | "sale"
  | "last"
  | "new";

export function createMockProductRepository(data: MockProductData): ProductRepository {
  const now = data.now ?? (() => new Date());
  const storesById = new Map(data.stores.map((store) => [store.id, store]));
  const categoriesBySlug = new Map(data.categories.map((c) => [c.slug, c]));
  const collectionTitles = new Map(data.collections.map((c) => [c.slug, c.title]));
  const colorsBySlug = new Map((data.colors ?? []).map((c) => [c.slug, c]));

  const colorOf = (slug: string): Color =>
    colorsBySlug.get(slug) ?? { slug, title: slug, hex: UNKNOWN_COLOR_HEX };

  /** Все товары с магазином, цветами и фото. Товар без магазина — битые данные, пропускаем. */
  function everything(): ProductWithStore[] {
    return data.products.flatMap((product) => {
      const store = storesById.get(product.storeId);
      if (!store) return [];
      const images = data.resolveImages ? data.resolveImages(product) : product.images;
      const colors = [...new Set(product.variants.map((v) => v.color))].map(colorOf);
      return [{ ...product, images, store, colors }];
    });
  }

  const available = () => everything().filter((item) => isPurchasable(item));

  function searchableText(item: ProductWithStore): string {
    return [
      item.title,
      item.description,
      item.store.name,
      categoriesBySlug.get(item.category)?.title ?? "",
      ...item.styles.map((slug) => collectionTitles.get(slug) ?? ""),
      ...getInStockVariants(item).map((v) => colorOf(v.color).title),
    ].join(" ");
  }

  const inStockColors = (item: ProductWithStore) =>
    new Set(getInStockVariants(item).map((v) => v.color));

  function matches(
    item: ProductWithStore,
    query: ProductQuery,
    at: Date,
    skip?: Dimension,
  ): boolean {
    const on = (dimension: Dimension) => dimension !== skip;
    if (on("text") && query.text && !matchesText(searchableText(item), query.text)) return false;
    if (on("city") && query.city && item.store.city !== query.city) return false;
    if (on("storeId") && query.storeId && item.storeId !== query.storeId) return false;
    if (on("stores") && query.stores?.length && !query.stores.includes(item.store.slug)) {
      return false;
    }
    if (on("category") && query.category && item.category !== query.category) return false;
    if (on("gender") && query.gender && item.gender !== query.gender && item.gender !== "unisex") {
      return false;
    }
    if (on("sizes") && query.sizes?.length) {
      const inStock = getInStockSizes(item);
      if (!query.sizes.some((size) => inStock.some((own) => sameSize(size, own)))) return false;
    }
    if (on("colors") && query.colors?.length) {
      const own = inStockColors(item);
      if (!query.colors.some((slug) => own.has(slug))) return false;
    }
    if (
      on("styles") &&
      query.styles?.length &&
      !query.styles.some((s) => item.styles.includes(s))
    ) {
      return false;
    }
    if (on("price")) {
      if (query.priceMin !== undefined && item.price < query.priceMin) return false;
      if (query.priceMax !== undefined && item.price > query.priceMax) return false;
    }
    if (on("sale") && query.onlyDiscounted && !isDiscounted(item)) return false;
    if (on("last") && query.onlyLastSize && !hasLastSize(item)) return false;
    if (on("new") && query.onlyNew && !isNewProduct(item, at)) return false;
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

  /**
   * Считает значения одного измерения. `universe` — все доступные товары города
   * (значение показывается, даже если с текущими условиями даёт 0), `pool` — товары,
   * подходящие под запрос без этого измерения.
   */
  function countValues(
    universe: readonly ProductWithStore[],
    pool: readonly ProductWithStore[],
    valuesOf: (item: ProductWithStore) => Iterable<string>,
    selected: readonly string[] = [],
  ): Map<string, number> {
    const counts = new Map<string, number>();
    for (const item of universe) for (const value of valuesOf(item)) counts.set(value, 0);
    for (const value of selected) if (!counts.has(value)) counts.set(value, 0);
    for (const item of pool) {
      for (const value of new Set(valuesOf(item))) counts.set(value, (counts.get(value) ?? 0) + 1);
    }
    return counts;
  }

  /**
   * Сетка товара: по его однозначным размерам (48, 50 → RU), иначе по категории.
   * Нужна для неоднозначных размеров вроде 46 (и RU, и обувь).
   */
  function productSizeSystem(item: ProductWithStore): SizeSystem {
    const votes = new Map<SizeSystem, number>();
    for (const size of new Set(item.variants.map((v) => v.size))) {
      const system = sizeSystemOf(size);
      if (system) votes.set(system, (votes.get(system) ?? 0) + 1);
    }
    const best = [...votes].sort((a, b) => b[1] - a[1])[0];
    return best?.[0] ?? categoriesBySlug.get(item.category)?.sizeSystem ?? "letter";
  }

  function sizeSystemFor(item: ProductWithStore, size: string): SizeSystem {
    return sizeSystemOf(size) ?? productSizeSystem(item);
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

    async getFacets(query = {}, priceRanges: readonly PriceRange[] = []): Promise<CatalogFacets> {
      const at = now();
      // Вселенная значений: доступные товары того же города и магазина, что и запрос.
      const universe = available().filter(
        (item) =>
          (!query.city || item.store.city === query.city) &&
          (!query.storeId || item.storeId === query.storeId),
      );
      const poolWithout = (dimension: Dimension) =>
        universe.filter((item) => matches(item, query, at, dimension));

      const options = (
        counts: Map<string, number>,
        label: (value: string) => string = (value) => value,
      ): FacetOption[] =>
        [...counts].map(([value, count]) => ({ value, label: label(value), count }));

      // Пол: унисекс засчитывается и «женщинам», и «мужчинам».
      const genderCounts = countValues(
        universe,
        poolWithout("gender"),
        (item) => (item.gender === "unisex" ? ["women", "men"] : [item.gender]),
        query.gender ? [query.gender] : [],
      );
      const genders = (["women", "men"] as const)
        .filter((value) => genderCounts.has(value))
        .map((value) => ({ value, label: value, count: genderCounts.get(value) ?? 0 }));

      const categoryCounts = countValues(
        universe,
        poolWithout("category"),
        (item) => [item.category],
        query.category ? [query.category] : [],
      );
      const categories = data.categories
        .filter((category) => categoryCounts.has(category.slug))
        .map((category) => ({
          value: category.slug,
          label: category.title,
          count: categoryCounts.get(category.slug) ?? 0,
        }));

      // Размеры: считаем по своим размерам товара, выбранные «32» и «W32» — одно и то же.
      const sizePool = poolWithout("sizes");
      const systemsBySize = new Map<string, SizeSystem>();
      for (const item of universe) {
        for (const size of getInStockSizes(item)) {
          if (!systemsBySize.has(size)) systemsBySize.set(size, sizeSystemFor(item, size));
        }
      }
      for (const size of query.sizes ?? []) {
        if (![...systemsBySize.keys()].some((own) => sameSize(own, size))) {
          systemsBySize.set(size, sizeSystemOf(size) ?? "letter");
        }
      }
      const sizeCounts = new Map<string, number>();
      for (const size of systemsBySize.keys()) {
        sizeCounts.set(
          size,
          sizePool.filter((item) => getInStockSizes(item).some((own) => sameSize(own, size)))
            .length,
        );
      }
      const sizes: SizeFacetGroup[] = SIZE_SYSTEM_ORDER.map((system) => ({
        system,
        options: sortSizes(
          [...systemsBySize].filter(([, own]) => own === system).map(([size]) => size),
        ).map((size) => ({ value: size, label: size, count: sizeCounts.get(size) ?? 0 })),
      })).filter((group) => group.options.length > 0);

      const colorCounts = countValues(
        universe,
        poolWithout("colors"),
        (item) => inStockColors(item),
        query.colors ?? [],
      );
      const dictionaryOrder = [...colorsBySlug.keys()];
      const colors = [...colorCounts.keys()]
        .sort((a, b) => {
          const ia = dictionaryOrder.indexOf(a);
          const ib = dictionaryOrder.indexOf(b);
          return (ia === -1 ? Infinity : ia) - (ib === -1 ? Infinity : ib) || a.localeCompare(b);
        })
        .map((slug) => {
          const color = colorOf(slug);
          return { value: slug, label: color.title, hex: color.hex, count: colorCounts.get(slug)! };
        });

      const styleCounts = countValues(
        universe,
        poolWithout("styles"),
        (item) => item.styles,
        query.styles ?? [],
      );
      const styles = data.collections
        .filter((collection) => styleCounts.has(collection.slug))
        .map((collection) => ({
          value: collection.slug,
          label: collection.title,
          count: styleCounts.get(collection.slug) ?? 0,
        }));

      const storeCounts = countValues(
        universe,
        poolWithout("stores"),
        (item) => [item.store.slug],
        query.stores ?? [],
      );
      const storeNames = new Map(data.stores.map((store) => [store.slug, store.name]));
      const stores = options(storeCounts, (slug) => storeNames.get(slug) ?? slug).sort((a, b) =>
        a.label.localeCompare(b.label, "ru"),
      );

      const flags = {
        sale: poolWithout("sale").filter((item) => isDiscounted(item)).length,
        last: poolWithout("last").filter((item) => hasLastSize(item)).length,
        new: poolWithout("new").filter((item) => isNewProduct(item, at)).length,
      };

      const pricePool = poolWithout("price");
      const prices = pricePool.map((item) => item.price);
      const inRange = (price: number, range: PriceRange) =>
        (range.min === undefined || price >= range.min) &&
        (range.max === undefined || price <= range.max);

      return {
        genders,
        categories,
        sizes,
        colors,
        styles,
        stores,
        flags,
        priceRanges: priceRanges.map(
          (range) => pricePool.filter((item) => inRange(item.price, range)).length,
        ),
        priceMin: prices.length ? Math.min(...prices) : null,
        priceMax: prices.length ? Math.max(...prices) : null,
      };
    },
  };
}
