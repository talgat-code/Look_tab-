import { extractSearchFilters } from "@/lib/search-query";
import type { ProductQuery } from "@/types";

export interface NormalizedSearch {
  query: ProductQuery;
  /** true — из строки поиска что-то извлечено, адрес нужно заменить на нормализованный. */
  changed: boolean;
}

/**
 * Превращает «худи, размер L, до 18 000 ₸» в явные фильтры. Явно заданные в адресе фильтры
 * сильнее текста: бюджет и размеры берутся из строки, только если соответствующего параметра
 * в адресе нет. Распознанные слова убираются из текста.
 *
 * Страница каталога делает по результату redirect на чистый адрес. Благодаря этому чипы
 * активных фильтров можно снять (в тексте уже нет «до 18 000», нечему вернуть фильтр),
 * а повторная нормализация даёт `changed: false`, то есть цикла редиректов нет.
 */
export function normalizeSearchText(query: ProductQuery): NormalizedSearch {
  if (!query.text) return { query, changed: false };

  const extracted = extractSearchFilters(query.text, {
    budget: query.priceMax === undefined,
    sizes: !query.sizes?.length,
  });
  const foundSomething = extracted.priceMax !== undefined || extracted.sizes.length > 0;
  if (!foundSomething) return { query, changed: false };

  const next: ProductQuery = { ...query };
  if (extracted.text) next.text = extracted.text;
  else delete next.text;
  if (extracted.priceMax !== undefined) next.priceMax = extracted.priceMax;
  if (extracted.sizes.length > 0) next.sizes = extracted.sizes;
  // Страница из прежнего набора фильтров может не существовать в новом.
  delete next.page;
  return { query: next, changed: true };
}
