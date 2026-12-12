import type { Category, City, Color, StyleCollection } from "@/types";
import { mapCategory, type DictionariesRow } from "./mappers";
import type { RpcClient } from "./rpc";

export interface Dictionaries {
  categories: Category[];
  colors: Color[];
  styles: StyleCollection[];
  cities: City[];
}

export interface DictionaryCache {
  get(): Promise<Dictionaries>;
}

/**
 * Справочники меняются редко: держим их в памяти процесса ttlMs (по умолчанию минуту),
 * чтобы каждая страница не делала лишний запрос. Ошибка запроса кеш не портит.
 */
export function createDictionaryCache(
  rpc: RpcClient,
  { ttlMs = 60_000, now = Date.now }: { ttlMs?: number; now?: () => number } = {},
): DictionaryCache {
  let cached: { at: number; value: Promise<Dictionaries> } | null = null;
  return {
    get() {
      if (cached && now() - cached.at < ttlMs) return cached.value;
      const value = rpc.call<DictionariesRow>("dictionaries").then((row) => ({
        categories: row.categories.map(mapCategory),
        colors: row.colors,
        styles: row.styles,
        cities: row.cities,
      }));
      cached = { at: now(), value };
      value.catch(() => {
        if (cached?.value === value) cached = null;
      });
      return value;
    },
  };
}
