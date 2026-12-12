import { createStoredList, type EventSource, type StorageLike } from "@/lib/stored-list";
import { parseFavorites, toggleFavorite } from "./favorites";

export const FAVORITES_KEY = "looktab:favorites";

export type FavoritesSnapshot = readonly string[];

interface Options {
  /** localStorage; null на сервере. */
  storage: StorageLike | null;
  /** window: источник события `storage` из других вкладок. */
  events?: EventSource | null;
}

/** Хранилище избранного для useSyncExternalStore (подробности — lib/stored-list). */
export function createFavoritesStore(options: Options) {
  const list = createStoredList({ ...options, key: FAVORITES_KEY, parse: parseFavorites });
  return {
    getSnapshot: list.getSnapshot,
    getServerSnapshot: list.getServerSnapshot,
    subscribe: list.subscribe,
    toggle: (productId: string) => list.write(toggleFavorite(list.getSnapshot(), productId)),
    remove: (productId: string) => list.write(list.getSnapshot().filter((id) => id !== productId)),
    /** Заменить список целиком (синхронизация с сервером после входа). */
    replace: (ids: readonly string[]) => list.write(ids),
  };
}
