import type { Metadata } from "next";
import { connection } from "next/server";
import { CollectionsGrid } from "@/components/marketing/CollectionsGrid";
import { FaqSection } from "@/components/marketing/FaqSection";
import { FinalCta } from "@/components/marketing/FinalCta";
import { FreshSection, type FreshTab } from "@/components/marketing/FreshSection";
import { FreshnessBlock } from "@/components/marketing/FreshnessBlock";
import { ForStores } from "@/components/marketing/ForStores";
import { Hero } from "@/components/marketing/Hero";
import { HeroSearch } from "@/components/marketing/HeroSearch";
import { HowItWorks } from "@/components/marketing/HowItWorks";
import { ProductGrid } from "@/components/catalog/ProductGrid";
import { routes } from "@/config/navigation";
import { cities, siteConfig } from "@/config/site";
import { ru } from "@/content/ru";
import { FavoriteButton } from "@/features/favorites/FavoriteButton";
import { heroExampleHref, type HeroExampleKey } from "@/features/landing/examples";
import { LeadForm } from "@/features/leads/LeadForm";
import { toSearchParams } from "@/lib/url-state";
import { collectionRepository, productRepository } from "@/server/repositories";
import type { ProductQuery, ProductWithStore } from "@/types";

const t = ru.landing;

export const metadata: Metadata = {
  title: { absolute: t.meta.title },
  description: t.meta.description,
  alternates: { canonical: "/" },
  openGraph: { title: t.meta.title, description: t.meta.description, url: "/" },
};

const FRESH_LIMIT = 8;
const FRESH_QUERIES: Record<FreshTab["key"], ProductQuery> = {
  sale: { onlyDiscounted: true, sort: "discount" },
  last: { onlyLastSize: true },
  new: { onlyNew: true, sort: "newest" },
};

export default async function HomePage() {
  // Даты «обновлено» и «новинка» считаются от текущего момента, поэтому страница динамическая.
  await connection();
  const city = siteConfig.defaultCity;
  const now = new Date();

  const [collections, counts, facets, sale, last, fresh] = await Promise.all([
    collectionRepository.list(),
    productRepository.countByStyle({ city }),
    productRepository.getFacets({ city }),
    productRepository.list({ city, pageSize: FRESH_LIMIT, ...FRESH_QUERIES.sale }),
    productRepository.list({ city, pageSize: FRESH_LIMIT, ...FRESH_QUERIES.last }),
    productRepository.list({ city, pageSize: FRESH_LIMIT, ...FRESH_QUERIES.new }),
  ]);

  const grid = (items: readonly ProductWithStore[]) => (
    <ProductGrid
      products={items}
      now={now}
      getHref={(product) => routes.product(product.slug)}
      renderAction={(product) => <FavoriteButton productId={product.id} title={product.title} />}
    />
  );

  const results = { sale, last, new: fresh };
  const tabs: FreshTab[] = (["sale", "last", "new"] as const).map((key) => ({
    key,
    label: t.fresh.tabs[key],
    total: results[key].total,
    href: `${routes.catalog}?${toSearchParams(FRESH_QUERIES[key]).toString()}`,
    linkLabel: t.fresh.tabLinks[key],
    content: grid(results[key].items),
  }));

  const examples = (Object.keys(t.hero.examples) as HeroExampleKey[]).map((key) => ({
    label: t.hero.examples[key],
    href: heroExampleHref(key),
  }));

  return (
    <>
      <Hero
        search={<HeroSearch sizes={facets.sizes} cities={cities} defaultCity={city} />}
        examples={examples}
      />
      <CollectionsGrid
        collections={collections.map((collection) => ({
          ...collection,
          count: counts[collection.slug] ?? 0,
          href: routes.collection(collection.slug),
        }))}
      />
      <HowItWorks />
      <FreshSection tabs={tabs} />
      <FreshnessBlock />
      <ForStores form={<LeadForm />} />
      <FaqSection />
      <FinalCta />
    </>
  );
}
