/**
 * Единственная точка подключения источника данных.
 *
 * Сейчас — моки из src/data/mock. Переход на PostgreSQL + Prisma: написать
 * реализации интерфейсов из ./types на базе Prisma Client и заменить пять
 * строк ниже. Страницы и компоненты при этом не меняются.
 */
import { categories, collections, products, stores } from "@/data/mock";
import { createImageResolver } from "../product-images";
import { createMockProductRepository } from "./mock/product-repository";
import {
  createMockCategoryRepository,
  createMockCollectionRepository,
  createMockStoreRepository,
} from "./mock/simple-repositories";
import type {
  CategoryRepository,
  CollectionRepository,
  ProductRepository,
  StoreRepository,
} from "./types";

export const productRepository: ProductRepository = createMockProductRepository({
  products,
  stores,
  categories,
  collections,
  resolveImages: createImageResolver(),
});
export const storeRepository: StoreRepository = createMockStoreRepository(stores);
export const collectionRepository: CollectionRepository =
  createMockCollectionRepository(collections);
export const categoryRepository: CategoryRepository = createMockCategoryRepository(categories);

export type {
  CatalogFacets,
  CategoryRepository,
  CollectionRepository,
  FacetsScope,
  LookupOptions,
  ProductRepository,
  StoreRepository,
} from "./types";
