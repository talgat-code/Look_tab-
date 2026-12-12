import { UNKNOWN_COLOR_HEX } from "@/lib/colors";
import { isPurchasable } from "@/lib/product";
import { SIZE_SYSTEM_ORDER, sameSize, sizeSystemOf, sortSizes } from "@/lib/sizes";
import type {
  CatalogFacets,
  FacetOption,
  Paginated,
  PriceRange,
  ProductImage,
  ProductQuery,
  ProductWithStore,
  SizeFacetGroup,
  SizeSystem,
} from "@/types";
import type { FacetsScope, LookupOptions, ProductRepository } from "../types";
import {
  mapProduct,
  passThroughUrls,
  type ImageUrlResolver,
  type ProductRow,
  type StoreRow,
} from "./mappers";
import { isUuid, type RpcClient } from "./rpc";
import type { DictionaryCache } from "./dictionaries";

interface SqlProductRepositoryOptions {
  rpc: RpcClient;
  dictionaries: DictionaryCache;
  toUrl?: ImageUrlResolver;
  /** Фото по соглашению public/images/products/<slug>/, если в базе у товара только плейсхолдеры. */
  resolveImages?: (product: ProductWithStore) => ProductImage[];
}

interface SearchResult {
  items: ProductRow[];
  total: number;
  page: number;
  pageSize: number;
  pageCount: number;
}

interface FacetsRow {
  genders: { value: string; count: number }[] | null;
  categories: Record<string, number> | null;
  sizes: { value: string; count: number; system: SizeSystem | null }[] | null;
  colors: Record<string, number> | null;
  styles: Record<string, number> | null;
  stores: Record<string, number> | null;
  flags: { sale: number; last: number; new: number };
  priceRanges: number[];
  priceMin: number | null;
  priceMax: number | null;
}

/** ProductQuery → параметры catalog_search (только то, что понимает SQL; мусор отбрасывается). */
export function toRpcQuery(query: ProductQuery): Record<string, unknown> {
  const q: Record<string, unknown> = {};
  if (query.text) q.text = query.text;
  if (query.city) q.city = query.city;
  if (query.storeId)
    q.storeId = isUuid(query.storeId) ? query.storeId : "00000000-0000-0000-0000-000000000000";
  if (query.stores?.length) q.stores = query.stores;
  if (query.category) q.category = query.category;
  if (query.gender) q.gender = query.gender;
  if (query.sizes?.length) q.sizes = query.sizes;
  if (query.colors?.length) q.colors = query.colors;
  if (query.styles?.length) q.styles = query.styles;
  if (query.priceMin !== undefined) q.priceMin = query.priceMin;
  if (query.priceMax !== undefined) q.priceMax = query.priceMax;
  if (query.onlyDiscounted) q.onlyDiscounted = true;
  if (query.onlyLastSize) q.onlyLastSize = true;
  if (query.onlyNew) q.onlyNew = true;
  if (query.sort) q.sort = query.sort;
  if (query.page !== undefined) q.page = Math.trunc(query.page);
  if (query.pageSize !== undefined) q.pageSize = Math.trunc(query.pageSize);
  return q;
}

export function createSqlProductRepository({
  rpc,
  dictionaries,
  toUrl = passThroughUrls,
  resolveImages,
}: SqlProductRepositoryOptions): ProductRepository {
  function map(row: ProductRow): ProductWithStore {
    const product = mapProduct(row, toUrl);
    if (resolveImages && product.images.every((image) => image.src === null)) {
      return { ...product, images: resolveImages(product) };
    }
    return product;
  }

  const visible = (item: ProductWithStore, options: LookupOptions) =>
    options.includeUnavailable ? true : isPurchasable(item);

  async function byIds(ids: readonly string[]): Promise<ProductWithStore[]> {
    const valid = ids.filter(isUuid);
    if (valid.length === 0) return [];
    const rows = await rpc.call<ProductRow[]>("products_json", { ids: valid });
    return (rows ?? []).map(map);
  }

  return {
    async list(query = {}): Promise<Paginated<ProductWithStore>> {
      const result = await rpc.call<SearchResult>("catalog_search", { q: toRpcQuery(query) });
      return {
        items: result.items.map(map),
        total: result.total,
        page: result.page,
        pageSize: result.pageSize,
        pageCount: result.pageCount,
      };
    },

    async getBySlug(slug, options = {}) {
      const row = await rpc.call<ProductRow | null>("product_by_slug", { p_slug: slug });
      if (!row) return null;
      const item = map(row);
      return visible(item, options) ? item : null;
    },

    async listByIds(ids, options = {}) {
      const byId = new Map((await byIds(ids)).map((item) => [item.id, item]));
      return ids.flatMap((id) => {
        const item = byId.get(id);
        return item && visible(item, options) ? [item] : [];
      });
    },

    async listSimilar(productId, limit = 4) {
      if (!isUuid(productId)) return [];
      const rows = await rpc.call<ProductRow[]>("catalog_similar", {
        p_id: productId,
        p_limit: limit,
      });
      return (rows ?? []).map(map);
    },

    async countByStore(scope: FacetsScope = {}) {
      const counts = await rpc.call<{ stores: Record<string, number> }>("catalog_counts", {
        q: scope.city ? { city: scope.city } : {},
      });
      return counts.stores;
    },

    async countByStyle(scope: FacetsScope = {}) {
      const [counts, dict] = await Promise.all([
        rpc.call<{ styles: Record<string, number> }>("catalog_counts", {
          q: scope.city ? { city: scope.city } : {},
        }),
        dictionaries.get(),
      ]);
      return Object.fromEntries(dict.styles.map((s) => [s.slug, counts.styles[s.slug] ?? 0]));
    },

    async getFacets(query = {}, priceRanges: readonly PriceRange[] = []): Promise<CatalogFacets> {
      const [raw, dict, stores] = await Promise.all([
        rpc.call<FacetsRow>("catalog_facets", {
          q: toRpcQuery(query),
          ranges: priceRanges.map((r) => ({ min: r.min ?? null, max: r.max ?? null })),
        }),
        dictionaries.get(),
        rpc.call<StoreRow[]>("stores_list", { p_city: null }),
      ]);
      return assembleFacets(raw, query, dict, stores);
    },
  };
}

/** Добавляет к ответу базы подписи, порядок справочников и выбранные значения без товаров. */
function assembleFacets(
  raw: FacetsRow,
  query: ProductQuery,
  dict: Awaited<ReturnType<DictionaryCache["get"]>>,
  stores: readonly StoreRow[],
): CatalogFacets {
  const withSelected = (
    counts: Record<string, number> | null,
    selected: readonly string[] = [],
  ) => {
    const map = new Map(Object.entries(counts ?? {}));
    for (const value of selected) if (!map.has(value)) map.set(value, 0);
    return map;
  };

  const genderMap = new Map((raw.genders ?? []).map((g) => [g.value, g.count]));
  if (query.gender && !genderMap.has(query.gender)) genderMap.set(query.gender, 0);
  const genders: FacetOption[] = (["women", "men"] as const)
    .filter((g) => genderMap.has(g))
    .map((g) => ({ value: g, label: g, count: genderMap.get(g)! }));

  const categoryCounts = withSelected(raw.categories, query.category ? [query.category] : []);
  const categories = dict.categories
    .filter((c) => categoryCounts.has(c.slug))
    .map((c) => ({ value: c.slug, label: c.title, count: categoryCounts.get(c.slug)! }));

  const sizeRows = [...(raw.sizes ?? [])];
  for (const size of query.sizes ?? []) {
    if (!sizeRows.some((row) => sameSize(row.value, size))) {
      sizeRows.push({ value: size, count: 0, system: sizeSystemOf(size) ?? "letter" });
    }
  }
  const sizes: SizeFacetGroup[] = SIZE_SYSTEM_ORDER.map((system) => {
    const rows = sizeRows.filter((row) => (row.system ?? "letter") === system);
    const countOf = new Map(rows.map((row) => [row.value, row.count]));
    return {
      system,
      options: sortSizes(rows.map((row) => row.value)).map((value) => ({
        value,
        label: value,
        count: countOf.get(value) ?? 0,
      })),
    };
  }).filter((group) => group.options.length > 0);

  const colorCounts = withSelected(raw.colors, query.colors);
  const colorOrder = dict.colors.map((c) => c.slug);
  const colorBySlug = new Map(dict.colors.map((c) => [c.slug, c]));
  const colors = [...colorCounts.keys()]
    .sort((a, b) => {
      const ia = colorOrder.indexOf(a);
      const ib = colorOrder.indexOf(b);
      return (ia === -1 ? Infinity : ia) - (ib === -1 ? Infinity : ib) || a.localeCompare(b);
    })
    .map((slug) => {
      const color = colorBySlug.get(slug);
      return {
        value: slug,
        label: color?.title ?? slug,
        hex: color?.hex ?? UNKNOWN_COLOR_HEX,
        count: colorCounts.get(slug)!,
      };
    });

  const styleCounts = withSelected(raw.styles, query.styles);
  const styles = dict.styles
    .filter((s) => styleCounts.has(s.slug))
    .map((s) => ({ value: s.slug, label: s.title, count: styleCounts.get(s.slug)! }));

  const storeCounts = withSelected(raw.stores, query.stores);
  const storeNames = new Map(stores.map((s) => [s.slug, s.name]));
  const storeOptions = [...storeCounts]
    .map(([value, count]) => ({ value, label: storeNames.get(value) ?? value, count }))
    .sort((a, b) => a.label.localeCompare(b.label, "ru"));

  return {
    genders,
    categories,
    sizes,
    colors,
    styles,
    stores: storeOptions,
    flags: raw.flags,
    priceRanges: raw.priceRanges ?? [],
    priceMin: raw.priceMin,
    priceMax: raw.priceMax,
  };
}
