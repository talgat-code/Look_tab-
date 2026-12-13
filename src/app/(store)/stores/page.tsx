import type { Metadata } from "next";
import { connection } from "next/server";
import { Store as StoreIcon } from "lucide-react";
import { StoreCard } from "@/components/catalog/StoreCard";
import { Container } from "@/components/layout/Container";
import { EmptyState } from "@/components/ui/EmptyState";
import { routes } from "@/config/navigation";
import { indexCatalogPages, siteConfig } from "@/config/site";
import { ru } from "@/content/ru";
import { plural } from "@/lib/plural";
import { productRepository, storeGallery, storeRepository } from "@/server/repositories";
import { isSupabaseConfigured } from "@/server/supabase/env";

const t = ru.storesPage;

export const metadata: Metadata = {
  title: t.meta.title,
  description: t.meta.description,
  alternates: { canonical: routes.stores },
  robots: indexCatalogPages ? undefined : { index: false, follow: true },
};

export default async function StoresPage() {
  // С базой список и счётчики живые (и сборка не ходит в сеть); на моках страница статическая.
  if (isSupabaseConfigured()) await connection();
  const city = siteConfig.defaultCity;
  const [stores, perStore] = await Promise.all([
    storeRepository.list({ city }),
    productRepository.countByStore({ city }),
  ]);

  return (
    <Container className="pt-6 pb-section md:pt-section-sm">
      <header className="mb-6 max-w-2xl md:mb-10">
        <h1 className="font-display text-display-lg">{t.title}</h1>
        <p className="mt-2 text-base text-muted">{t.lead}</p>
      </header>

      {stores.length === 0 ? (
        <EmptyState
          icon={<StoreIcon aria-hidden />}
          title={t.empty.title}
          description={t.empty.text}
        />
      ) : (
        <ul className="grid grid-cols-1 gap-3 sm:grid-cols-2 md:gap-5 lg:grid-cols-3">
          {stores.map((store) => {
            const count = perStore[store.id] ?? 0;
            return (
              <li key={store.id}>
                <StoreCard
                  store={store}
                  href={routes.store(store.slug)}
                  headingLevel={2}
                  meta={
                    count > 0
                      ? t.itemsCount(count, plural(count, t.items))
                      : storeGallery(store.slug).length > 0
                        ? t.photos
                        : t.soon
                  }
                />
              </li>
            );
          })}
        </ul>
      )}
    </Container>
  );
}
