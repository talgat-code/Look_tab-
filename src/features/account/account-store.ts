"use client";

import { useSyncExternalStore } from "react";

export type AccountState =
  | { status: "unknown" }
  | { status: "guest" }
  | { status: "user"; user: { id: string; displayName: string | null; avatarUrl: string | null } };

const UNKNOWN: AccountState = { status: "unknown" };
let state: AccountState = UNKNOWN;
const listeners = new Set<() => void>();

/** Кто вошёл — для клиентских островов (подсказки «войдите, чтобы синхронизировать»). */
export function setAccount(next: AccountState) {
  state = next;
  listeners.forEach((listener) => listener());
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function useAccount(): AccountState {
  return useSyncExternalStore(
    subscribe,
    () => state,
    () => UNKNOWN,
  );
}
