import type { Metadata } from "next";
import { connection } from "next/server";
import { ProductRail } from "@/components/catalog/ProductRail";
import { SearchBar } from "@/components/catalog/SearchBar";
import { StoreCard } from "@/components/catalog/StoreCard";
import { Container } from "@/components/layout/Container";
import { SectionHeading } from "@/components/layout/SectionHeading";
import { FaqSection } from "@/components/marketing/FaqSection";
import { ForStores } from "@/components/marketing/ForStores";
import { PromoBanner } from "@/components/marketing/PromoBanner";
import { WeeklyDeals } from "@/components/marketing/WeeklyDeals";
import { ChipLink } from "@/components/ui/Chip";
import { routes } from "@/config/navigation";
import { siteConfig } from "@/config/site";
import { ru } from "@/content/ru";
import { FavoriteButton } from "@/features/favorites/FavoriteButton";
import { LeadForm } from "@/features/leads/LeadForm";
import { isSupabaseConfigured } from "@/server/supabase/env";
import { plural } from "@/lib/plural";
import { getDiscountPercent } from "@/lib/product";
import {
  collectionRepository,
  productRepository,
  storeGallery,
  storeRepository,
} from "@/server/repositories";

const t = ru.landing;

export const metadata: Metadata = {
  title: { absolute: t.meta.title },
  description: t.meta.description,
  alternates: { canonical: "/" },
  openGraph: { title: t.meta.title, description: t.meta.description, url: "/" },
};

const FINDS_LIMIT = 10;

const QUICK = [
  { key: "all", href: routes.catalog },
  { key: "women", href: `${routes.catalog}?gender=women` },
  { key: "men", href: `${routes.catalog}?gender=men` },
  { key: "sale", href: `${routes.catalog}?sale=1` },
] as const;

export default async function HomePage() {
  // Даты «обновлено» считаются от текущего момента, поэтому страница динамическая.
  await connection();
  const city = siteConfig.defaultCity;
  const now = new Date();

  const [finds, stores, perStore, collections, perStyle] = await Promise.all([
    productRepository.list({ city, onlyDiscounted: true, sort: "discount", pageSize: FINDS_LIMIT }),
    storeRepository.list({ city }),
    productRepository.countByStore({ city }),
    collectionRepository.list(),
    productRepository.countByStyle({ city }),
  ]);

  return (
    <>
      <Container className="flex flex-col gap-5 pt-4 md:gap-6 md:pt-6">
        <SearchBar />
        <PromoBanner />

        <nav
          aria-label={t.quick.label}
          className="-mx-gutter scrollbar-none overflow-x-auto px-gutter"
        >
          <ul className="flex gap-2">
            {QUICK.map((chip) => (
              <li key={chip.key}>
                <ChipLink href={chip.href} selected={chip.key === "all"}>
                  {t.quick[chip.key]}
                </ChipLink>
              </li>
            ))}
          </ul>
        </nav>
      </Container>

      <WeeklyDeals
        maxDiscount={Math.max(0, ...finds.items.map(getDiscountPercent))}
        href={`${routes.catalog}?sale=1&sort=discount`}
      >
        <ProductRail
          labelledBy="finds-title"
          products={finds.items}
          now={now}
          getHref={(product) => routes.product(product.slug)}
          renderAction={(product) => (
            <FavoriteButton productId={product.id} title={product.title} />
          )}
        />
      </WeeklyDeals>

      <section aria-labelledby="nearby-title" className="pt-8 md:pt-12">
        <Container>
          <SectionHeading
            id="nearby-title"
            title={t.nearby.title}
            link={{ href: routes.stores, label: t.nearby.all, ariaLabel: t.nearby.allLabel }}
          />
          <ul className="-mx-gutter scrollbar-none flex snap-x snap-mandatory scroll-px-gutter gap-3 overflow-x-auto px-gutter pb-2 md:mx-0 md:grid md:grid-cols-2 md:gap-5 md:overflow-visible md:px-0 lg:grid-cols-4">
            {stores.map((store) => {
              const count = perStore[store.id] ?? 0;
              return (
                <li key={store.id} className="w-3/5 shrink-0 snap-start md:w-auto">
                  <StoreCard
                    store={store}
                    href={routes.store(store.slug)}
                    meta={
                      count > 0
                        ? t.nearby.items(count, plural(count, t.styles.count))
                        : storeGallery(store.slug).length > 0
                          ? ru.storesPage.photos
                          : ru.storesPage.soon
                    }
                  />
                </li>
              );
            })}
          </ul>
        </Container>
      </section>

      <section aria-labelledby="styles-title" className="pt-8 md:pt-12">
        <Container>
          <SectionHeading id="styles-title" title={t.styles.title} />
          <ul className="flex flex-wrap gap-2">
            {collections
              .filter((collection) => (perStyle[collection.slug] ?? 0) > 0)
              .map((collection) => (
                <li key={collection.slug}>
                  <ChipLink href={routes.collection(collection.slug)}>
                    {collection.title}
                    <span className="text-muted figures">{perStyle[collection.slug]}</span>
                  </ChipLink>
                </li>
              ))}
          </ul>
        </Container>
      </section>

      <ForStores
        form={<LeadForm />}
        registerHref={isSupabaseConfigured() ? routes.dashboard : undefined}
      />
      <FaqSection />
    </>
  );
}
