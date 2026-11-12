import type { ProductQuery } from "@/types";

export interface CatalogSeo {
  indexable: boolean;
  /** Значение canonical: путь с query или просто /catalog. */
  canonicalQuery: ProductQuery;
}

/**
 * Что из каталога отдавать поисковикам.
 *
 * Индексируем: чистый /catalog, подборку (`?style=<один стиль>`) и номера страниц (`?page=N`)
 * этих двух. Всё остальное, то есть поиск, размеры, цены и любые сочетания, закрыто noindex:
 * комбинаций бесконечно много, это дубликаты и «тонкие» страницы.
 * Лишние параметры в канонических адресах убираются.
 */
export function getCatalogSeo(query: ProductQuery, knownStyles: readonly string[]): CatalogSeo {
  const { styles, page, ...rest } = query;
  const hasOtherFilters = Object.values(rest).some((value) => value !== undefined);
  const singleKnownStyle = styles?.length === 1 && knownStyles.includes(styles[0]!);
  const noStyles = !styles?.length;

  const indexable = !hasOtherFilters && (noStyles || singleKnownStyle);
  if (!indexable) return { indexable: false, canonicalQuery: {} };

  return {
    indexable: true,
    canonicalQuery: {
      ...(singleKnownStyle ? { styles } : {}),
      ...(page && page > 1 ? { page } : {}),
    },
  };
}
