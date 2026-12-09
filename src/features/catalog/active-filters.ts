import { routes } from "@/config/navigation";
import { siteConfig } from "@/config/site";
import { ru } from "@/content/ru";
import { formatPrice } from "@/lib/format-price";
import { toSearchParams } from "@/lib/url-state";
import type { ProductQuery } from "@/types";

const t = ru.catalogPage;

export interface ActiveFilter {
  /** Стабильный ключ: тип + значение. */
  key: string;
  label: string;
  /** Адрес каталога без этого фильтра. */
  removeHref: string;
}

/**
 * Адрес каталога (или страницы магазина — `basePath`) для набора фильтров.
 * Номер страницы не переносим: набор результатов меняется.
 */
export function catalogHref(query: ProductQuery, basePath: string = routes.catalog): string {
  const { page: _page, ...rest } = query;
  void _page;
  const qs = toSearchParams(rest).toString();
  return qs ? `${basePath}?${qs}` : basePath;
}

/** Подписи значений по slug: то, что нельзя восстановить из адреса. */
export interface FilterLabels {
  styles?: Readonly<Record<string, string>>;
  categories?: Readonly<Record<string, string>>;
  colors?: Readonly<Record<string, string>>;
  stores?: Readonly<Record<string, string>>;
}

const without = (query: ProductQuery, ...keys: (keyof ProductQuery)[]): ProductQuery => {
  const copy = { ...query };
  for (const key of keys) delete copy[key];
  return copy;
};

/**
 * Активные фильтры для чипов над сеткой. Каждый чип — ссылка на каталог без этого фильтра,
 * поэтому снятие работает без JavaScript. Город по умолчанию не показываем: он не выбор пользователя.
 */
export function buildActiveFilters(
  query: ProductQuery,
  labels: FilterLabels = {},
  basePath: string = routes.catalog,
): ActiveFilter[] {
  const filters: ActiveFilter[] = [];
  const href = (next: ProductQuery) => catalogHref(next, basePath);

  if (query.text) {
    filters.push({
      key: "text",
      label: t.active.text(query.text),
      removeHref: href(without(query, "text")),
    });
  }
  for (const size of query.sizes ?? []) {
    filters.push({
      key: `size:${size}`,
      label: t.active.sizes(size),
      removeHref: href({ ...query, sizes: query.sizes!.filter((s) => s !== size) }),
    });
  }
  if (query.gender) {
    filters.push({
      key: "gender",
      label: t.active.gender(t.genders[query.gender]),
      removeHref: href(without(query, "gender")),
    });
  }
  if (query.category) {
    filters.push({
      key: "category",
      label: labels.categories?.[query.category] ?? query.category,
      removeHref: href(without(query, "category")),
    });
  }
  for (const slug of query.colors ?? []) {
    filters.push({
      key: `color:${slug}`,
      label: t.active.color(labels.colors?.[slug] ?? slug),
      removeHref: href({ ...query, colors: query.colors!.filter((c) => c !== slug) }),
    });
  }
  for (const slug of query.stores ?? []) {
    filters.push({
      key: `store:${slug}`,
      label: t.active.store(labels.stores?.[slug] ?? slug),
      removeHref: href({ ...query, stores: query.stores!.filter((c) => c !== slug) }),
    });
  }
  for (const slug of query.styles ?? []) {
    filters.push({
      key: `style:${slug}`,
      label: labels.styles?.[slug] ?? slug,
      removeHref: href({ ...query, styles: query.styles!.filter((s) => s !== slug) }),
    });
  }
  if (query.priceMin !== undefined) {
    filters.push({
      key: "priceMin",
      label: t.active.priceFrom(formatPrice(query.priceMin)),
      removeHref: href(without(query, "priceMin")),
    });
  }
  if (query.priceMax !== undefined) {
    filters.push({
      key: "priceMax",
      label: t.active.priceTo(formatPrice(query.priceMax)),
      removeHref: href(without(query, "priceMax")),
    });
  }
  if (query.onlyDiscounted) {
    filters.push({
      key: "sale",
      label: t.active.sale,
      removeHref: href(without(query, "onlyDiscounted")),
    });
  }
  if (query.onlyLastSize) {
    filters.push({
      key: "last",
      label: t.active.last,
      removeHref: href(without(query, "onlyLastSize")),
    });
  }
  if (query.onlyNew) {
    filters.push({
      key: "new",
      label: t.active.isNew,
      removeHref: href(without(query, "onlyNew")),
    });
  }
  if (query.city && query.city !== siteConfig.defaultCity) {
    filters.push({
      key: "city",
      label: t.active.city(query.city),
      removeHref: href(without(query, "city")),
    });
  }
  return filters;
}

export interface EmptySuggestion {
  key: string;
  label: string;
  href: string;
}

/** Что можно ослабить, если ничего не нашлось: по ссылке на каждое действующее условие. */
export function buildEmptySuggestions(
  query: ProductQuery,
  basePath: string = routes.catalog,
): EmptySuggestion[] {
  const e = t.empty;
  const suggestions: EmptySuggestion[] = [];
  const add = (key: string, label: string, next: ProductQuery) =>
    suggestions.push({ key, label, href: catalogHref(next, basePath) });

  if (query.text) add("text", e.dropText(query.text), without(query, "text"));
  if (query.sizes?.length) add("sizes", e.dropSizes, without(query, "sizes"));
  if (query.priceMin !== undefined || query.priceMax !== undefined) {
    add("price", e.dropPrice, without(query, "priceMin", "priceMax"));
  }
  if (query.gender) add("gender", e.dropGender, without(query, "gender"));
  if (query.category) add("category", e.dropCategory, without(query, "category"));
  if (query.colors?.length) add("colors", e.dropColors, without(query, "colors"));
  if (query.stores?.length) add("stores", e.dropStores, without(query, "stores"));
  if (query.styles?.length) add("styles", e.dropStyles, without(query, "styles"));
  if (query.onlyDiscounted) add("sale", e.dropSale, without(query, "onlyDiscounted"));
  if (query.onlyLastSize) add("last", e.dropLast, without(query, "onlyLastSize"));
  if (query.onlyNew) add("new", e.dropNew, without(query, "onlyNew"));
  return suggestions;
}

/** Сколько фильтров стоит за кнопкой «Фильтры» (без текста и сортировки). */
export function countPanelFilters(query: ProductQuery): number {
  return (
    (query.gender ? 1 : 0) +
    (query.category ? 1 : 0) +
    (query.sizes?.length ?? 0) +
    (query.colors?.length ?? 0) +
    (query.stores?.length ?? 0) +
    (query.styles?.length ?? 0) +
    (query.priceMin !== undefined ? 1 : 0) +
    (query.priceMax !== undefined ? 1 : 0) +
    (query.onlyDiscounted ? 1 : 0) +
    (query.onlyLastSize ? 1 : 0) +
    (query.onlyNew ? 1 : 0)
  );
}
