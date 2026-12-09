import type { Category, Color, Store, StyleCollection } from "@/types";
import type {
  CategoryRepository,
  CollectionRepository,
  ColorRepository,
  StoreRepository,
} from "../types";

export function createMockStoreRepository(stores: readonly Store[]): StoreRepository {
  return {
    async list(filter = {}) {
      return stores.filter((store) => !filter.city || store.city === filter.city);
    },
    async getBySlug(slug) {
      return stores.find((store) => store.slug === slug) ?? null;
    },
    async getById(id) {
      return stores.find((store) => store.id === id) ?? null;
    },
  };
}

export function createMockCollectionRepository(
  collections: readonly StyleCollection[],
): CollectionRepository {
  return {
    async list() {
      return [...collections];
    },
    async getBySlug(slug) {
      return collections.find((collection) => collection.slug === slug) ?? null;
    },
  };
}

export function createMockCategoryRepository(categories: readonly Category[]): CategoryRepository {
  return {
    async list() {
      return [...categories];
    },
    async getBySlug(slug) {
      return categories.find((category) => category.slug === slug) ?? null;
    },
  };
}

export function createMockColorRepository(colors: readonly Color[]): ColorRepository {
  return {
    async list() {
      return [...colors];
    },
  };
}
