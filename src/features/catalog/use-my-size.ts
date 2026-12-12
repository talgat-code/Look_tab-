"use client";

import { useSyncExternalStore } from "react";
import { createStoredList } from "@/lib/stored-list";
import { MY_SIZE_KEY, parseMySizes } from "./my-size";

function browserStorage(): Storage | null {
  try {
    return window.localStorage;
  } catch {
    return null;
  }
}

const isBrowser = typeof window !== "undefined";

/** Один экземпляр на вкладку; его же синхронизирует с профилем features/account. */
export const mySizeStore = createStoredList({
  key: MY_SIZE_KEY,
  parse: parseMySizes,
  storage: isBrowser ? browserStorage() : null,
  events: isBrowser ? window : null,
});

/** «Мой размер»: в localStorage; после входа синхронизируется с профилем (features/account). */
export function useMySize() {
  const sizes = useSyncExternalStore(
    mySizeStore.subscribe,
    mySizeStore.getSnapshot,
    mySizeStore.getServerSnapshot,
  );
  return { sizes, save: mySizeStore.write };
}
