/**
 * Единственная точка подключения источника данных.
 *
 * - Заданы NEXT_PUBLIC_SUPABASE_URL и NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY → Supabase
 *   (функции Postgres из supabase/migrations через /rpc, роль anon, RLS).
 * - Иначе — моки из src/data/mock. Сайт работает и без базы.
 *
 * Обе реализации проходят один контрактный тест (contract.test.ts).
 */
import { categories, collections, colors, products, stores } from "@/data/mock";
import { getSupabasePublicEnv, storagePublicUrl } from "../supabase/env";
import { createImageResolver } from "../product-images";
import { createStoreGalleryResolver } from "../store-gallery";
import { createMockProductRepository } from "./mock/product-repository";
import {
  createMockCategoryRepository,
  createMockCollectionRepository,
  createMockColorRepository,
  createMockStoreRepository,
} from "./mock/simple-repositories";
import { createDictionaryCache } from "./sql/dictionaries";
import type { ImageUrlResolver } from "./sql/mappers";
import { createSqlProductRepository } from "./sql/product-repository";
import { supabaseRpc, type RpcClient } from "./sql/rpc";
import {
  createSqlCategoryRepository,
  createSqlCollectionRepository,
  createSqlColorRepository,
  createSqlStoreRepository,
} from "./sql/simple-repositories";
import type {
  CategoryRepository,
  CollectionRepository,
  ColorRepository,
  ProductRepository,
  StoreRepository,
} from "./types";

interface Repositories {
  productRepository: ProductRepository;
  storeRepository: StoreRepository;
  collectionRepository: CollectionRepository;
  categoryRepository: CategoryRepository;
  colorRepository: ColorRepository;
}

/** Источник данных: "supabase" или "mock". Нужен страницам состояния и /api/health. */
export type DataSource = "supabase" | "mock";

function lazyRpc(): RpcClient {
  // Клиент создаётся при первом запросе: модуль импортируется и при сборке без сети.
  let client: RpcClient | null = null;
  return {
    async call<T>(fn: string, args?: Record<string, unknown>) {
      if (!client) {
        const { publicClient } = await import("../supabase/clients");
        client = supabaseRpc(publicClient());
      }
      return client.call<T>(fn, args);
    },
  };
}

function build(): Repositories & { dataSource: DataSource } {
  const env = getSupabasePublicEnv();
  const resolveImages = createImageResolver();

  if (env) {
    const rpc = lazyRpc();
    const toUrl: ImageUrlResolver = (path, bucket) => storagePublicUrl(env.url, bucket, path);
    const dictionaries = createDictionaryCache(rpc);
    return {
      dataSource: "supabase",
      productRepository: createSqlProductRepository({ rpc, dictionaries, toUrl, resolveImages }),
      storeRepository: createSqlStoreRepository(rpc, toUrl),
      collectionRepository: createSqlCollectionRepository(dictionaries),
      categoryRepository: createSqlCategoryRepository(dictionaries),
      colorRepository: createSqlColorRepository(dictionaries),
    };
  }

  return {
    dataSource: "mock",
    productRepository: createMockProductRepository({
      products,
      stores,
      categories,
      collections,
      colors,
      resolveImages,
    }),
    storeRepository: createMockStoreRepository(stores),
    collectionRepository: createMockCollectionRepository(collections),
    categoryRepository: createMockCategoryRepository(categories),
    colorRepository: createMockColorRepository(colors),
  };
}

const repos = build();

/** Фото бутика без цен из public/images/stores/<slug>/gallery (одинаково для моков и Supabase). */
export const storeGallery = createStoreGalleryResolver();

export const dataSource: DataSource = repos.dataSource;
export const productRepository = repos.productRepository;
export const storeRepository = repos.storeRepository;
export const collectionRepository = repos.collectionRepository;
export const categoryRepository = repos.categoryRepository;
export const colorRepository = repos.colorRepository;

export type {
  CatalogFacets,
  CategoryRepository,
  CollectionRepository,
  ColorRepository,
  FacetOption,
  FacetsScope,
  LookupOptions,
  PriceRange,
  ProductRepository,
  SizeFacetGroup,
  StoreRepository,
} from "./types";
