import type { MetadataRoute } from "next";
import { connection } from "next/server";
import { routes } from "@/config/navigation";
import { indexCatalogPages, siteConfig } from "@/config/site";
import { collectionRepository, productRepository, storeRepository } from "@/server/repositories";
import { isSupabaseConfigured } from "@/server/supabase/env";

const absolute = (path: string) => `${siteConfig.url}${path}`;

/**
 * Всегда: главная, «О проекте», политика. Каталог, подборки (`/catalog?style=…`) и карточки
 * товаров, магазины добавляются, только когда данные настоящие (indexCatalogPages, то есть
 * NEXT_PUBLIC_DEMO_DATA=false). С демо-данными в sitemap не должно быть выдуманных магазинов.
 * Адреса `/favorites`, `/design` и `/api` в sitemap не входят.
 */
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const entries: MetadataRoute.Sitemap = [
    { url: absolute(routes.home), changeFrequency: "weekly", priority: 1 },
    { url: absolute(routes.about), changeFrequency: "monthly", priority: 0.4 },
    { url: absolute(routes.privacy), changeFrequency: "yearly", priority: 0.2 },
  ];
  if (!indexCatalogPages) return entries;
  // Данные из базы читаются на запросе, а не на сборке.
  if (isSupabaseConfigured()) await connection();

  const [collections, stores, products] = await Promise.all([
    collectionRepository.list(),
    storeRepository.list({ city: siteConfig.defaultCity }),
    productRepository.list({ city: siteConfig.defaultCity, pageSize: 60 }),
  ]);

  return [
    ...entries,
    { url: absolute(routes.catalog), changeFrequency: "daily", priority: 0.9 },
    ...collections.map((collection) => ({
      url: absolute(routes.collection(collection.slug)),
      changeFrequency: "daily" as const,
      priority: 0.7,
    })),
    { url: absolute(routes.stores), changeFrequency: "weekly", priority: 0.7 },
    ...stores.map((store) => ({
      url: absolute(routes.store(store.slug)),
      changeFrequency: "daily" as const,
      priority: 0.7,
    })),
    ...products.items.map((product) => ({
      url: absolute(routes.product(product.slug)),
      lastModified: new Date(product.updatedAt),
      changeFrequency: "daily" as const,
      priority: 0.6,
    })),
  ];
}
