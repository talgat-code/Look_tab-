import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { ActiveFilters } from "@/components/catalog/ActiveFilters";
import { CatalogEmpty } from "@/components/catalog/CatalogEmpty";
import { ProductGrid, ProductGridSkeleton } from "@/components/catalog/ProductGrid";
import { Container } from "@/components/layout/Container";
import { Breadcrumbs } from "@/components/ui/Breadcrumbs";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Pagination } from "@/components/ui/Pagination";
import { routes } from "@/config/navigation";
import { cities, indexCatalogPages, siteConfig } from "@/config/site";
import { ru } from "@/content/ru";
import {
  buildActiveFilters,
  buildEmptySuggestions,
  catalogHref,
  countPanelFilters,
} from "@/features/catalog/active-filters";
import { CatalogFilterSheet, CatalogSidebar, SortSelect } from "@/features/catalog/CatalogFilters";
import { getCatalogFor } from "@/features/catalog/get-catalog";
import { normalizeSearchText } from "@/features/catalog/normalize-search";
import { getCatalogSeo } from "@/features/catalog/seo";
import { FavoriteButton } from "@/features/favorites/FavoriteButton";
import { plural } from "@/lib/plural";
import { parseProductQuery, toSearchParams } from "@/lib/url-state";
import { collectionRepository, productRepository } from "@/server/repositories";
import type { ProductQuery } from "@/types";

const t = ru.catalogPage;

type SearchParams = Promise<Record<string, string | string[] | undefined>>;

export async function generateMetadata({
  searchParams,
}: {
  searchParams: SearchParams;
}): Promise<Metadata> {
  const urlQuery = normalizeSearchText(parseProductQuery(await searchParams)).query;
  const collections = await collectionRepository.list();
  const seo = getCatalogSeo(
    urlQuery,
    collections.map((collection) => collection.slug),
  );

  const style = collections.find((collection) => collection.slug === urlQuery.styles?.[0]);
  const title = urlQuery.text
    ? t.meta.searchTitle(urlQuery.text)
    : seo.indexable && style
      ? t.meta.styleTitle(style.title)
      : t.meta.title;
  const description = seo.indexable && style ? style.description : t.meta.description;

  const canonicalQs = toSearchParams(seo.canonicalQuery).toString();
  const canonical = canonicalQs ? `${routes.catalog}?${canonicalQs}` : routes.catalog;

  return {
    title,
    description,
    alternates: { canonical },
    robots: seo.indexable && indexCatalogPages ? undefined : { index: false, follow: true },
    openGraph: { title, description, url: canonical },
  };
}

const pageHref = (query: ProductQuery, page: number) => {
  const qs = toSearchParams({ ...query, page }).toString();
  return qs ? `${routes.catalog}?${qs}` : routes.catalog;
};

async function CatalogResults({
  urlQuery,
  styleTitles,
}: {
  urlQuery: ProductQuery;
  styleTitles: Record<string, string>;
}) {
  const { result } = await getCatalogFor(urlQuery);
  const now = new Date();
  const chips = buildActiveFilters(urlQuery, styleTitles);
  const resetHref = routes.catalog;

  return (
    <>
      <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <p className="figures text-sm text-muted" role="status">
          {t.found(result.total)} {plural(result.total, t.itemForms)}
        </p>
        <SortSelect />
      </div>

      <ActiveFilters filters={chips} resetHref={resetHref} />

      <div className={chips.length > 0 ? "mt-6" : undefined}>
        {result.total === 0 ? (
          <CatalogEmpty
            suggestions={buildEmptySuggestions(urlQuery)}
            resetHref={resetHref}
            hasFilters={chips.length > 0}
          />
        ) : (
          <>
            <ProductGrid
              products={result.items}
              now={now}
              headingLevel={2}
              className="lg:grid-cols-3 xl:grid-cols-4"
              getHref={(product) => routes.product(product.slug)}
              renderAction={(product) => (
                <FavoriteButton productId={product.id} title={product.title} />
              )}
            />
            <Pagination
              page={result.page}
              pageCount={result.pageCount}
              getHref={(page) => pageHref(urlQuery, page)}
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

export default async function CatalogPage({ searchParams }: { searchParams: SearchParams }) {
  const parsed = parseProductQuery(await searchParams);

  // «худи, размер L, до 18 000 ₸» в строке поиска → явные фильтры в адресе.
  const normalized = normalizeSearchText(parsed);
  if (normalized.changed) redirect(catalogHref(normalized.query));
  const urlQuery = normalized.query;

  const [collections, facets] = await Promise.all([
    collectionRepository.list(),
    productRepository.getFacets({ city: siteConfig.defaultCity }),
  ]);
  const styleOptions = collections.map(({ slug, title }) => ({ slug, title }));
  const styleTitles = Object.fromEntries(styleOptions.map(({ slug, title }) => [slug, title]));

  // Подборка: каталог с одним стилем. Для неё свой заголовок и описание.
  const onlyStyle =
    urlQuery.styles?.length === 1 && countPanelFilters(urlQuery) === 1 && !urlQuery.text
      ? collections.find((collection) => collection.slug === urlQuery.styles![0])
      : undefined;

  const filterOptions = {
    styleOptions,
    sizeOptions: facets.sizes,
    cities,
    defaultCity: siteConfig.defaultCity,
  };

  const hiddenParams = [
    ...toSearchParams({ ...urlQuery, text: undefined, page: undefined }).entries(),
  ];

  return (
    <Container className="pt-6 pb-section">
      <Breadcrumbs
        label={ru.productPage.breadcrumbLabel}
        items={[
          { label: t.breadcrumbHome, href: routes.home },
          onlyStyle ? { label: t.title, href: routes.catalog } : { label: t.title },
          ...(onlyStyle ? [{ label: onlyStyle.title }] : []),
        ]}
      />

      <header className="mt-4 mb-8 max-w-3xl">
        {onlyStyle && <p className="mb-3 label-mono text-muted">{t.collectionEyebrow}</p>}
        <h1 className="font-display text-display-lg text-balance">
          {onlyStyle ? onlyStyle.title : t.title}
        </h1>
        {onlyStyle && <p className="mt-4 text-lg text-muted">{onlyStyle.description}</p>}
      </header>

      {/* Поиск — обычная GET-форма: работает без JavaScript и сохраняет остальные фильтры. */}
      <form
        action={routes.catalog}
        method="get"
        role="search"
        className="mb-6 flex items-end gap-2"
      >
        <Input
          label={t.searchLabel}
          hideLabel
          name="q"
          type="search"
          autoComplete="off"
          placeholder={t.searchPlaceholder}
          defaultValue={urlQuery.text ?? ""}
          key={urlQuery.text ?? ""}
          wrapperClassName="flex-1"
        />
        {hiddenParams.map(([name, value]) => (
          <input key={name} type="hidden" name={name} value={value} />
        ))}
        <Button type="submit" size="md">
          {t.searchSubmit}
        </Button>
      </form>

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
            <CatalogResults urlQuery={urlQuery} styleTitles={styleTitles} />
          </Suspense>
        </div>
      </div>
    </Container>
  );
}
