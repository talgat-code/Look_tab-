import { Suspense } from "react";
import { ActiveFilters } from "@/components/catalog/ActiveFilters";
import { CatalogEmpty } from "@/components/catalog/CatalogEmpty";
import { ProductGrid, ProductGridSkeleton } from "@/components/catalog/ProductGrid";
import { Pagination } from "@/components/ui/Pagination";
import { routes } from "@/config/navigation";
import { cities, siteConfig } from "@/config/site";
import { ru } from "@/content/ru";
import { FavoriteButton } from "@/features/favorites/FavoriteButton";
import { plural } from "@/lib/plural";
import { toSearchParams } from "@/lib/url-state";
import type { CatalogFacets, FacetOption, ProductQuery } from "@/types";
import { buildActiveFilters, buildEmptySuggestions, type FilterLabels } from "./active-filters";
import {
  CatalogFilterSheet,
  CatalogSidebar,
  SortSelect,
  type FilterOptions,
} from "./CatalogFilters";
import { getCatalogFacets, getCatalogFor } from "./get-catalog";
import { QuickFilters } from "./QuickFilters";

const t = ru.catalogPage;

const labelMap = (options: readonly FacetOption[]) =>
  Object.fromEntries(options.map((option) => [option.value, option.label]));

/** Подписи активных фильтров берутся из тех же счётчиков: лишних запросов нет. */
function labelsFrom(facets: CatalogFacets): FilterLabels {
  return {
    styles: labelMap(facets.styles),
    categories: labelMap(facets.categories),
    colors: labelMap(facets.colors),
    stores: labelMap(facets.stores),
  };
}

interface CatalogBrowserProps {
  /** Условия из адреса страницы. */
  urlQuery: ProductQuery;
  /** Адрес страницы, который меняют фильтры. */
  basePath?: string;
  /** Условия, которые страница добавляет сама (магазин на странице магазина). */
  fixed?: ProductQuery;
  /** Скрыть выбор магазина. */
  hideStores?: boolean;
  /** Уровень заголовков карточек: 2, если над сеткой только h1; 3 под h2. */
  headingLevel?: 2 | 3;
}

async function CatalogResults({
  urlQuery,
  basePath,
  fixed,
  labels,
  headingLevel,
}: Required<Pick<CatalogBrowserProps, "urlQuery" | "basePath" | "headingLevel">> & {
  fixed?: ProductQuery;
  labels: FilterLabels;
}) {
  const { result } = await getCatalogFor(urlQuery, fixed);
  const now = new Date();
  const chips = buildActiveFilters(urlQuery, labels, basePath);

  return (
    <>
      <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <p className="text-sm text-muted figures" role="status">
          {t.found(result.total)} {plural(result.total, t.itemForms)}
        </p>
        <SortSelect basePath={basePath} />
      </div>

      <ActiveFilters filters={chips} resetHref={basePath} />

      <div className={chips.length > 0 ? "mt-6" : undefined}>
        {result.total === 0 ? (
          <CatalogEmpty
            suggestions={buildEmptySuggestions(urlQuery, basePath)}
            resetHref={basePath}
            hasFilters={chips.length > 0}
          />
        ) : (
          <>
            <ProductGrid
              products={result.items}
              now={now}
              headingLevel={headingLevel}
              className="lg:grid-cols-3 xl:grid-cols-4"
              getHref={(product) => routes.product(product.slug)}
              renderAction={(product) => (
                <FavoriteButton productId={product.id} title={product.title} />
              )}
            />
            <Pagination
              page={result.page}
              pageCount={result.pageCount}
              getHref={(page) => {
                const qs = toSearchParams({ ...urlQuery, page }).toString();
                return qs ? `${basePath}?${qs}` : basePath;
              }}
              labels={{
                nav: t.pagination.label,
                previous: t.pagination.previous,
                next: t.pagination.next,
                page: t.pagination.page,
                current: t.pagination.current,
              }}
              className="mt-12"
            />
          </>
        )}
      </div>
    </>
  );
}

/**
 * Каталог с фильтрами: быстрые чипы, шторка на телефоне, боковая панель на десктопе,
 * выдача с активными фильтрами и пагинацией. Используется в каталоге и на странице магазина.
 */
export async function CatalogBrowser({
  urlQuery,
  basePath = routes.catalog,
  fixed,
  hideStores = false,
  headingLevel = 2,
}: CatalogBrowserProps) {
  const facets = await getCatalogFacets(urlQuery, fixed);
  const filterOptions: FilterOptions = {
    facets,
    cities,
    defaultCity: siteConfig.defaultCity,
    basePath,
    fixed,
    hideStores,
  };

  return (
    <>
      <div className="mb-4">
        <QuickFilters basePath={basePath} />
      </div>

      <div className="mb-6 lg:hidden">
        <CatalogFilterSheet {...filterOptions} />
      </div>

      <div className="grid-page gap-y-8">
        <div className="col-span-3 hidden lg:block">
          <CatalogSidebar {...filterOptions} />
        </div>
        <div className="col-span-4 md:col-span-8 lg:col-span-9">
          <Suspense
            key={toSearchParams(urlQuery).toString()}
            fallback={<ProductGridSkeleton count={8} className="lg:grid-cols-3 xl:grid-cols-4" />}
          >
            <CatalogResults
              urlQuery={urlQuery}
              basePath={basePath}
              fixed={fixed}
              labels={labelsFrom(facets)}
              headingLevel={headingLevel}
            />
          </Suspense>
        </div>
      </div>
    </>
  );
}
