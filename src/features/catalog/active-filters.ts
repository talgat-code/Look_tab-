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

/** Адрес каталога для набора фильтров. Номер страницы не переносим: набор результатов меняется. */
export function catalogHref(query: ProductQuery): string {
  const { page: _page, ...rest } = query;
  void _page;
  const qs = toSearchParams(rest).toString();
  return qs ? `${routes.catalog}?${qs}` : routes.catalog;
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
  styleTitles: Readonly<Record<string, string>>,
): ActiveFilter[] {
  const filters: ActiveFilter[] = [];

  if (query.text) {
    filters.push({
      key: "text",
      label: t.active.text(query.text),
      removeHref: catalogHref(without(query, "text")),
    });
  }
  for (const size of query.sizes ?? []) {
    filters.push({
      key: `size:${size}`,
      label: t.active.sizes(size),
      removeHref: catalogHref({ ...query, sizes: query.sizes!.filter((s) => s !== size) }),
    });
  }
  for (const slug of query.styles ?? []) {
    filters.push({
      key: `style:${slug}`,
      label: styleTitles[slug] ?? slug,
      removeHref: catalogHref({ ...query, styles: query.styles!.filter((s) => s !== slug) }),
    });
  }
  if (query.priceMin !== undefined) {
    filters.push({
      key: "priceMin",
      label: t.active.priceFrom(formatPrice(query.priceMin)),
      removeHref: catalogHref(without(query, "priceMin")),
    });
  }
  if (query.priceMax !== undefined) {
    filters.push({
      key: "priceMax",
      label: t.active.priceTo(formatPrice(query.priceMax)),
      removeHref: catalogHref(without(query, "priceMax")),
    });
  }
  if (query.onlyDiscounted) {
    filters.push({
      key: "sale",
      label: t.active.sale,
      removeHref: catalogHref(without(query, "onlyDiscounted")),
    });
  }
  if (query.onlyLastSize) {
    filters.push({
      key: "last",
      label: t.active.last,
      removeHref: catalogHref(without(query, "onlyLastSize")),
    });
  }
  if (query.onlyNew) {
    filters.push({
      key: "new",
      label: t.active.isNew,
      removeHref: catalogHref(without(query, "onlyNew")),
    });
  }
  if (query.city && query.city !== siteConfig.defaultCity) {
    filters.push({
      key: "city",
      label: t.active.city(query.city),
      removeHref: catalogHref(without(query, "city")),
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
export function buildEmptySuggestions(query: ProductQuery): EmptySuggestion[] {
  const e = t.empty;
  const suggestions: EmptySuggestion[] = [];
  const add = (key: string, label: string, next: ProductQuery) =>
    suggestions.push({ key, label, href: catalogHref(next) });

  if (query.text) add("text", e.dropText(query.text), without(query, "text"));
  if (query.sizes?.length) add("sizes", e.dropSizes, without(query, "sizes"));
  if (query.priceMin !== undefined || query.priceMax !== undefined) {
    add("price", e.dropPrice, without(query, "priceMin", "priceMax"));
  }
  if (query.styles?.length) add("styles", e.dropStyles, without(query, "styles"));
  if (query.onlyDiscounted) add("sale", e.dropSale, without(query, "onlyDiscounted"));
  if (query.onlyLastSize) add("last", e.dropLast, without(query, "onlyLastSize"));
  if (query.onlyNew) add("new", e.dropNew, without(query, "onlyNew"));
  return suggestions;
}

/** Сколько фильтров стоит за кнопкой «Фильтры» (без текста и сортировки). */
export function countPanelFilters(query: ProductQuery): number {
  return (
    (query.sizes?.length ?? 0) +
    (query.styles?.length ?? 0) +
    (query.priceMin !== undefined ? 1 : 0) +
    (query.priceMax !== undefined ? 1 : 0) +
    (query.onlyDiscounted ? 1 : 0) +
    (query.onlyLastSize ? 1 : 0) +
    (query.onlyNew ? 1 : 0)
  );
}
