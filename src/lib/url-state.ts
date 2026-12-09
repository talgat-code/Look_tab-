import type { GenderFilter, ProductQuery, ProductSort } from "@/types";

const SORTS: readonly ProductSort[] = ["newest", "price_asc", "price_desc", "discount"];
const GENDERS: readonly GenderFilter[] = ["women", "men"];

type RawParams = URLSearchParams | Record<string, string | string[] | undefined>;

function readAll(params: RawParams, key: string): string[] {
  if (params instanceof URLSearchParams) return params.getAll(key);
  const value = params[key];
  if (value === undefined) return [];
  return Array.isArray(value) ? value : [value];
}

const readOne = (params: RawParams, key: string): string | undefined => readAll(params, key)[0];

function readList(params: RawParams, key: string): string[] | undefined {
  const items = readAll(params, key)
    .flatMap((value) => value.split(","))
    .map((value) => value.trim())
    .filter(Boolean);
  return items.length > 0 ? [...new Set(items)] : undefined;
}

function readInt(params: RawParams, key: string, min: number): number | undefined {
  const raw = readOne(params, key);
  if (raw === undefined || raw.trim() === "") return undefined;
  const value = Number(raw);
  return Number.isInteger(value) && value >= min ? value : undefined;
}

const readFlag = (params: RawParams, key: string): true | undefined =>
  readOne(params, key) === "1" ? true : undefined;

/**
 * URL → фильтры каталога. Некорректные значения молча отбрасываются:
 * адрес из внешней ссылки никогда не должен ронять страницу.
 */
export function parseProductQuery(params: RawParams): ProductQuery {
  const text = readOne(params, "q")?.trim();
  const sort = readOne(params, "sort");
  const gender = readOne(params, "gender");
  const query: ProductQuery = {
    text: text || undefined,
    city: readOne(params, "city") || undefined,
    sizes: readList(params, "size"),
    styles: readList(params, "style"),
    category: readOne(params, "category") || undefined,
    gender: GENDERS.includes(gender as GenderFilter) ? (gender as GenderFilter) : undefined,
    colors: readList(params, "color"),
    stores: readList(params, "store"),
    priceMin: readInt(params, "priceMin", 0),
    priceMax: readInt(params, "priceMax", 0),
    onlyDiscounted: readFlag(params, "sale"),
    onlyLastSize: readFlag(params, "last"),
    onlyNew: readFlag(params, "new"),
    sort: SORTS.includes(sort as ProductSort) ? (sort as ProductSort) : undefined,
    page: readInt(params, "page", 1),
  };
  // Убираем undefined, чтобы объекты сравнивались и сериализовались предсказуемо.
  return Object.fromEntries(
    Object.entries(query).filter(([, value]) => value !== undefined),
  ) as ProductQuery;
}

/** Фильтры → URL. Значения по умолчанию (page=1, sort=newest) в адрес не попадают. */
export function toSearchParams(query: ProductQuery): URLSearchParams {
  const params = new URLSearchParams();
  if (query.text) params.set("q", query.text);
  if (query.city) params.set("city", query.city);
  if (query.sizes?.length) params.set("size", query.sizes.join(","));
  if (query.styles?.length) params.set("style", query.styles.join(","));
  if (query.category) params.set("category", query.category);
  if (query.gender) params.set("gender", query.gender);
  if (query.colors?.length) params.set("color", query.colors.join(","));
  if (query.stores?.length) params.set("store", query.stores.join(","));
  if (query.priceMin !== undefined) params.set("priceMin", String(query.priceMin));
  if (query.priceMax !== undefined) params.set("priceMax", String(query.priceMax));
  if (query.onlyDiscounted) params.set("sale", "1");
  if (query.onlyLastSize) params.set("last", "1");
  if (query.onlyNew) params.set("new", "1");
  if (query.sort && query.sort !== "newest") params.set("sort", query.sort);
  if (query.page && query.page > 1) params.set("page", String(query.page));
  return params;
}
