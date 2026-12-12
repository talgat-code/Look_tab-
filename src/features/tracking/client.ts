"use client";

import type { TrackingEventType } from "@/types";
import { MAX_EVENTS_PER_BATCH, type TrackingInput } from "./schema";

/**
 * Отправка событий из браузера. События копятся и уходят пачкой через sendBeacon:
 * переход по ссылке на WhatsApp не ждёт сети и не теряет событие.
 * Просмотры карточки и магазина считаются один раз за сессию вкладки.
 */
export const EVENTS_ENDPOINT = "/api/events";
const FLUSH_DELAY_MS = 1500;
const SEEN_KEY = "looktab:seen-events";

const queue: TrackingInput[] = [];
let timer: ReturnType<typeof setTimeout> | null = null;
let listening = false;

function flush() {
  if (timer) clearTimeout(timer);
  timer = null;
  if (queue.length === 0) return;
  const batch = queue.splice(0, MAX_EVENTS_PER_BATCH);
  const body = JSON.stringify({ events: batch });
  const sent =
    typeof navigator.sendBeacon === "function" &&
    navigator.sendBeacon(EVENTS_ENDPOINT, new Blob([body], { type: "application/json" }));
  if (!sent) {
    void fetch(EVENTS_ENDPOINT, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body,
      keepalive: true,
    }).catch(() => {});
  }
  if (queue.length > 0) flush();
}

function seenOnce(key: string): boolean {
  try {
    const seen = new Set<string>(JSON.parse(sessionStorage.getItem(SEEN_KEY) ?? "[]"));
    if (seen.has(key)) return true;
    seen.add(key);
    sessionStorage.setItem(SEEN_KEY, JSON.stringify([...seen].slice(-200)));
  } catch {
    // sessionStorage недоступен (приватный режим): считаем без дедупликации.
  }
  return false;
}

export function track(type: TrackingEventType, input: Omit<TrackingInput, "type"> = {}): void {
  if (typeof window === "undefined") return;
  if (
    (type === "card_view" || type === "store_view") &&
    seenOnce(`${type}:${input.productId ?? input.storeId}`)
  ) {
    return;
  }
  queue.push({ type, ...input });
  if (!listening) {
    listening = true;
    addEventListener("pagehide", flush);
    document.addEventListener("visibilitychange", () => {
      if (document.visibilityState === "hidden") flush();
    });
  }
  // Переход к продавцу уводит со страницы: отправляем сразу.
  if (type === "contact_click" || queue.length >= MAX_EVENTS_PER_BATCH) flush();
  else timer ??= setTimeout(flush, FLUSH_DELAY_MS);
}
