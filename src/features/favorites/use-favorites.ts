"use client";

import { useSyncExternalStore } from "react";
import { createFavoritesStore } from "./store";

function browserStorage(): Storage | null {
  try {
    return window.localStorage;
  } catch {
    // Доступ к localStorage может быть запрещён настройками браузера.
    return null;
  }
}

const isBrowser = typeof window !== "undefined";

/** Единственный экземпляр на вкладку: все кнопки и счётчик смотрят в одно хранилище. */
const store = createFavoritesStore({
  storage: isBrowser ? browserStorage() : null,
  events: isBrowser ? window : null,
});

export function useFavorites() {
  const ids = useSyncExternalStore(store.subscribe, store.getSnapshot, store.getServerSnapshot);
  return {
    ids,
    count: ids.length,
    isFavorite: (productId: string) => ids.includes(productId),
    toggle: store.toggle,
    remove: store.remove,
  };
}
