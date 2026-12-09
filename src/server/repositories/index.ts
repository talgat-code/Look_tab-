/**
 * Единственная точка подключения источника данных.
 *
 * Сейчас — моки из src/data/mock. Переход на PostgreSQL + Prisma: написать
 * реализации интерфейсов из ./types на базе Prisma Client и заменить пять
 * строк ниже. Страницы и компоненты при этом не меняются.
 */
import { categories, collections, colors, products, stores } from "@/data/mock";
import { createImageResolver } from "../product-images";
import { createMockProductRepository } from "./mock/product-repository";
import {
  createMockCategoryRepository,
  createMockCollectionRepository,
  createMockColorRepository,
  createMockStoreRepository,
} from "./mock/simple-repositories";
import type {
  CategoryRepository,
  CollectionRepository,
  ColorRepository,
  ProductRepository,
  StoreRepository,
} from "./types";

export const productRepository: ProductRepository = createMockProductRepository({
  products,
  stores,
  categories,
  collections,
  colors,
  resolveImages: createImageResolver(),
});
export const storeRepository: StoreRepository = createMockStoreRepository(stores);
export const collectionRepository: CollectionRepository =
  createMockCollectionRepository(collections);
export const categoryRepository: CategoryRepository = createMockCategoryRepository(categories);
export const colorRepository: ColorRepository = createMockColorRepository(colors);

export type {
  CatalogFacets,
  CategoryRepository,
  CollectionRepository,
  ColorRepository,
  FacetOption,
  PriceRange,
  SizeFacetGroup,
  FacetsScope,
  LookupOptions,
  ProductRepository,
  StoreRepository,
} from "./types";
