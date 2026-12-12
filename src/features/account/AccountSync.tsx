"use client";

import { useEffect } from "react";
import { mySizeStore } from "@/features/catalog/use-my-size";
import { favoritesStore } from "@/features/favorites/use-favorites";
import { setAccount } from "./account-store";
import { diffLists, firstSyncPatch, isEmptyDiff, mergeDiffs, type ListDiff } from "./sync";

const ENDPOINT = "/api/account";
const SYNCED_KEY = (userId: string) => `looktab:synced:${userId}`;
const PUSH_DELAY_MS = 400;

interface AccountResponse {
  user: { id: string; displayName: string | null; avatarUrl: string | null } | null;
  mySizes?: string[];
  favorites?: string[];
}

interface PatchResponse {
  favorites: string[];
  mySizes: string[];
}

function readFlag(key: string): boolean {
  try {
    return localStorage.getItem(key) === "1";
  } catch {
    return false;
  }
}

function writeFlag(key: string) {
  try {
    localStorage.setItem(key, "1");
  } catch {
    // Без localStorage слияние просто повторится при следующем входе — оно идемпотентно.
  }
}

async function patch(body: object): Promise<PatchResponse | null> {
  const response = await fetch(ENDPOINT, {
    method: "PATCH",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(body),
  }).catch(() => null);
  return response?.ok ? ((await response.json()) as PatchResponse) : null;
}

/**
 * Невидимый остров в корневом layout. Гость: ничего не делает (всё в localStorage).
 * После входа: один раз сливает локальное избранное и «мой размер» с аккаунтом, дальше
 * отправляет изменения на сервер и подтягивает их при возвращении на вкладку —
 * так избранное одинаковое на телефоне и компьютере.
 */
export function AccountSync() {
  useEffect(() => {
    let cancelled = false;
    let applying = false;
    let prevFavorites = favoritesStore.getSnapshot();
    let prevSizes = mySizeStore.getSnapshot();
    let pending: ListDiff = { add: [], remove: [] };
    let pendingSizes: string[] | null = null;
    let timer: ReturnType<typeof setTimeout> | null = null;
    let lastPull = 0;
    const unsubscribe: Array<() => void> = [];

    function apply(favorites: readonly string[], sizes: readonly string[]) {
      applying = true;
      favoritesStore.replace(favorites);
      mySizeStore.write(sizes);
      prevFavorites = favoritesStore.getSnapshot();
      prevSizes = mySizeStore.getSnapshot();
      applying = false;
    }

    async function flush() {
      timer = null;
      const body: { favorites?: ListDiff; mySizes?: string[] } = {};
      if (!isEmptyDiff(pending)) body.favorites = pending;
      if (pendingSizes) body.mySizes = pendingSizes;
      pending = { add: [], remove: [] };
      pendingSizes = null;
      if (!body.favorites && !body.mySizes) return;
      await patch(body);
    }

    function schedule() {
      if (timer) clearTimeout(timer);
      timer = setTimeout(flush, PUSH_DELAY_MS);
    }

    async function pull(first: boolean) {
      const response = await fetch(ENDPOINT, { cache: "no-store" }).catch(() => null);
      if (!response?.ok || cancelled) return null;
      const data = (await response.json()) as AccountResponse;
      if (!data.user) {
        setAccount({ status: "guest" });
        return null;
      }
      setAccount({ status: "user", user: data.user });
      lastPull = Date.now();

      let favorites = data.favorites ?? [];
      let sizes = data.mySizes ?? [];
      const flag = SYNCED_KEY(data.user.id);
      if (first && !readFlag(flag)) {
        const body = firstSyncPatch(
          { favorites: favoritesStore.getSnapshot(), mySizes: mySizeStore.getSnapshot() },
          { favorites, mySizes: sizes },
        );
        if (body.favorites || body.mySizes) {
          const merged = await patch(body);
          if (!merged || cancelled) return null;
          favorites = merged.favorites;
          sizes = merged.mySizes;
        }
        writeFlag(flag);
      }
      if (!timer) apply(favorites, sizes);
      return data.user;
    }

    void pull(true).then((user) => {
      if (!user || cancelled) return;
      unsubscribe.push(
        favoritesStore.subscribe(() => {
          const next = favoritesStore.getSnapshot();
          if (applying || next === prevFavorites) return;
          pending = mergeDiffs(pending, diffLists(prevFavorites, next));
          prevFavorites = next;
          schedule();
        }),
        mySizeStore.subscribe(() => {
          const next = mySizeStore.getSnapshot();
          if (applying || next === prevSizes) return;
          pendingSizes = [...next];
          prevSizes = next;
          schedule();
        }),
      );
      const onVisible = () => {
        if (document.visibilityState === "visible" && Date.now() - lastPull > 30_000) {
          void pull(false);
        } else if (document.visibilityState === "hidden" && timer) {
          clearTimeout(timer);
          void flush();
        }
      };
      document.addEventListener("visibilitychange", onVisible);
      unsubscribe.push(() => document.removeEventListener("visibilitychange", onVisible));
    });

    return () => {
      cancelled = true;
      if (timer) {
        clearTimeout(timer);
        void flush();
      }
      unsubscribe.forEach((fn) => fn());
    };
  }, []);

  return null;
}
