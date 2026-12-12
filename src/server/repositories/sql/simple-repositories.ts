import type {
  CategoryRepository,
  CollectionRepository,
  ColorRepository,
  StoreRepository,
} from "../types";
import type { DictionaryCache } from "./dictionaries";
import { mapStore, passThroughUrls, type ImageUrlResolver, type StoreRow } from "./mappers";
import { isUuid, type RpcClient } from "./rpc";

export function createSqlStoreRepository(
  rpc: RpcClient,
  toUrl: ImageUrlResolver = passThroughUrls,
): StoreRepository {
  return {
    async list(filter = {}) {
      const rows = await rpc.call<StoreRow[]>("stores_list", { p_city: filter.city ?? null });
      return (rows ?? []).map((row) => mapStore(row, toUrl));
    },
    async getBySlug(slug) {
      const row = await rpc.call<StoreRow | null>("store_by_slug", { p_slug: slug });
      return row ? mapStore(row, toUrl) : null;
    },
    async getById(id) {
      if (!isUuid(id)) return null;
      const row = await rpc.call<StoreRow | null>("store_by_id", { p_id: id });
      return row ? mapStore(row, toUrl) : null;
    },
  };
}

export function createSqlCollectionRepository(dictionaries: DictionaryCache): CollectionRepository {
  return {
    async list() {
      return (await dictionaries.get()).styles;
    },
    async getBySlug(slug) {
      return (await dictionaries.get()).styles.find((s) => s.slug === slug) ?? null;
    },
  };
}

export function createSqlCategoryRepository(dictionaries: DictionaryCache): CategoryRepository {
  return {
    async list() {
      return (await dictionaries.get()).categories;
    },
    async getBySlug(slug) {
      return (await dictionaries.get()).categories.find((c) => c.slug === slug) ?? null;
    },
  };
}

export function createSqlColorRepository(dictionaries: DictionaryCache): ColorRepository {
  return {
    async list() {
      return (await dictionaries.get()).colors;
    },
  };
}
