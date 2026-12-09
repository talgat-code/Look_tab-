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

const store = createStoredList({
  key: MY_SIZE_KEY,
  parse: parseMySizes,
  storage: isBrowser ? browserStorage() : null,
  events: isBrowser ? window : null,
});

/** «Мой размер»: размеры покупателя, сохранённые только на этом устройстве. */
export function useMySize() {
  const sizes = useSyncExternalStore(store.subscribe, store.getSnapshot, store.getServerSnapshot);
  return { sizes, save: store.write };
}
