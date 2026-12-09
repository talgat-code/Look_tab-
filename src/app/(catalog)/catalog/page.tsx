import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Container } from "@/components/layout/Container";
import { Breadcrumbs } from "@/components/ui/Breadcrumbs";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { routes } from "@/config/navigation";
import { indexCatalogPages } from "@/config/site";
import { ru } from "@/content/ru";
import { catalogHref, countPanelFilters } from "@/features/catalog/active-filters";
import { CatalogBrowser } from "@/features/catalog/CatalogBrowser";
import { normalizeSearchText } from "@/features/catalog/normalize-search";
import { getCatalogSeo } from "@/features/catalog/seo";
import { parseProductQuery, toSearchParams } from "@/lib/url-state";
import { collectionRepository } from "@/server/repositories";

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

export default async function CatalogPage({ searchParams }: { searchParams: SearchParams }) {
  const parsed = parseProductQuery(await searchParams);

  // «худи, размер L, до 18 000 ₸» в строке поиска → явные фильтры в адресе.
  const normalized = normalizeSearchText(parsed);
  if (normalized.changed) redirect(catalogHref(normalized.query));
  const urlQuery = normalized.query;

  const collections = await collectionRepository.list();

  // Подборка: каталог с одним стилем. Для неё свой заголовок и описание.
  const onlyStyle =
    urlQuery.styles?.length === 1 && countPanelFilters(urlQuery) === 1 && !urlQuery.text
      ? collections.find((collection) => collection.slug === urlQuery.styles![0])
      : undefined;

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
        {onlyStyle && <p className="mb-3 eyebrow text-muted">{t.collectionEyebrow}</p>}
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

      <CatalogBrowser urlQuery={urlQuery} />
    </Container>
  );
}
