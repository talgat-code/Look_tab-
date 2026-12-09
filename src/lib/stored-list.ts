export type StoredListSnapshot = readonly string[];

const EMPTY: StoredListSnapshot = Object.freeze([]);

export interface StorageLike {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
}

export interface StorageEventLike {
  key: string | null;
}

export interface EventSource {
  addEventListener(type: "storage", listener: (event: StorageEventLike) => void): void;
  removeEventListener(type: "storage", listener: (event: StorageEventLike) => void): void;
}

export interface StoredListOptions {
  /** Ключ в localStorage. */
  key: string;
  /** Разбор сохранённой строки; на мусор возвращает []. */
  parse: (raw: string | null) => string[];
  /** localStorage; null на сервере. */
  storage: StorageLike | null;
  /** window: источник события `storage` из других вкладок. */
  events?: EventSource | null;
}

/**
 * Список строк в localStorage для useSyncExternalStore (избранное, «мой размер»).
 *
 * - Снимок (`getSnapshot`) стабилен: пока строка в localStorage не изменилась, возвращается
 *   тот же массив. Иначе React уйдёт в бесконечный цикл перерисовок.
 * - На сервере и при гидрации отдаётся пустой список, поэтому разметка совпадает с серверной.
 * - Событие `storage` приходит только из ДРУГИХ вкладок, изменения в этой вкладке мы
 *   сообщаем подписчикам сами.
 * - Если localStorage недоступен (приватный режим, запрет), список живёт в памяти вкладки.
 */
export function createStoredList({ key, parse, storage, events = null }: StoredListOptions) {
  const listeners = new Set<() => void>();
  let fallbackRaw: string | null = null;
  let cachedRaw: string | null | undefined;
  let cached: StoredListSnapshot = EMPTY;

  function readRaw(): string | null {
    if (!storage) return fallbackRaw;
    try {
      return storage.getItem(key) ?? fallbackRaw;
    } catch {
      return fallbackRaw;
    }
  }

  function getSnapshot(): StoredListSnapshot {
    const raw = readRaw();
    if (raw === cachedRaw) return cached;
    cachedRaw = raw;
    const parsed = parse(raw);
    cached = parsed.length === 0 ? EMPTY : Object.freeze(parsed);
    return cached;
  }

  const getServerSnapshot = (): StoredListSnapshot => EMPTY;

  function notify() {
    listeners.forEach((listener) => listener());
  }

  function write(items: readonly string[]) {
    const raw = JSON.stringify(items);
    fallbackRaw = null;
    try {
      storage?.setItem(key, raw);
    } catch {
      fallbackRaw = raw;
    }
    if (!storage) fallbackRaw = raw;
    notify();
  }

  function onStorage(event: StorageEventLike) {
    // key === null: хранилище очищено целиком.
    if (event.key === key || event.key === null) notify();
  }

  function subscribe(listener: () => void): () => void {
    listeners.add(listener);
    if (listeners.size === 1) events?.addEventListener("storage", onStorage);
    return () => {
      listeners.delete(listener);
      if (listeners.size === 0) events?.removeEventListener("storage", onStorage);
    };
  }

  return { getSnapshot, getServerSnapshot, subscribe, write };
}

/** Разбор JSON-массива строк: всё лишнее отбрасывается, повторы убираются. */
export function parseStringList(raw: string | null, limit = 50): string[] {
  if (!raw) return [];
  try {
    const value: unknown = JSON.parse(raw);
    if (!Array.isArray(value)) return [];
    const items = value.filter((item): item is string => typeof item === "string" && item !== "");
    return [...new Set(items)].slice(0, limit);
  } catch {
    return [];
  }
}
