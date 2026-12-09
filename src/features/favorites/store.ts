import { parseFavorites, toggleFavorite } from "./favorites";

export const FAVORITES_KEY = "looktab:favorites";

export type FavoritesSnapshot = readonly string[];

const EMPTY: FavoritesSnapshot = Object.freeze([]);

interface StorageLike {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
}

interface StorageEventLike {
  key: string | null;
}

interface EventSource {
  addEventListener(type: "storage", listener: (event: StorageEventLike) => void): void;
  removeEventListener(type: "storage", listener: (event: StorageEventLike) => void): void;
}

interface Options {
  /** localStorage; null на сервере. */
  storage: StorageLike | null;
  /** window: источник события `storage` из других вкладок. */
  events?: EventSource | null;
}

/**
 * Хранилище избранного для useSyncExternalStore.
 *
 * - Снимок (`getSnapshot`) стабилен: пока строка в localStorage не изменилась, возвращается
 *   тот же массив. Иначе React уйдёт в бесконечный цикл перерисовок.
 * - На сервере и при гидрации отдаётся пустой список, поэтому разметка совпадает с серверной.
 * - Событие `storage` приходит только из ДРУГИХ вкладок, изменения в этой вкладке мы
 *   сообщаем подписчикам сами.
 * - Если localStorage недоступен (приватный режим, запрет), список живёт в памяти вкладки.
 */
export function createFavoritesStore({ storage, events = null }: Options) {
  const listeners = new Set<() => void>();
  let fallbackRaw: string | null = null;
  let cachedRaw: string | null | undefined;
  let cached: FavoritesSnapshot = EMPTY;

  function readRaw(): string | null {
    if (!storage) return fallbackRaw;
    try {
      return storage.getItem(FAVORITES_KEY) ?? fallbackRaw;
    } catch {
      return fallbackRaw;
    }
  }

  function getSnapshot(): FavoritesSnapshot {
    const raw = readRaw();
    if (raw === cachedRaw) return cached;
    cachedRaw = raw;
    const parsed = parseFavorites(raw);
    cached = parsed.length === 0 ? EMPTY : Object.freeze(parsed);
    return cached;
  }

  const getServerSnapshot = (): FavoritesSnapshot => EMPTY;

  function notify() {
    listeners.forEach((listener) => listener());
  }

  function write(ids: readonly string[]) {
    const raw = JSON.stringify(ids);
    fallbackRaw = null;
    try {
      storage?.setItem(FAVORITES_KEY, raw);
    } catch {
      fallbackRaw = raw;
    }
    if (!storage) fallbackRaw = raw;
    notify();
  }

  function onStorage(event: StorageEventLike) {
    // key === null: хранилище очищено целиком.
    if (event.key === FAVORITES_KEY || event.key === null) notify();
  }

  function subscribe(listener: () => void): () => void {
    listeners.add(listener);
    if (listeners.size === 1) events?.addEventListener("storage", onStorage);
    return () => {
      listeners.delete(listener);
      if (listeners.size === 0) events?.removeEventListener("storage", onStorage);
    };
  }

  return {
    getSnapshot,
    getServerSnapshot,
    subscribe,
    toggle: (productId: string) => write(toggleFavorite(getSnapshot(), productId)),
    remove: (productId: string) => write(getSnapshot().filter((id) => id !== productId)),
  };
}
