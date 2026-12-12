import type { TrackingEvent, TrackingEventType } from "@/types";

interface EventInput {
  productId?: string;
  storeId?: string;
  source?: string;
}

/**
 * Собирает событие учёта (форма данных). Отправка — client.ts → POST /api/events → таблица events.
 * Контракт зафиксирован сейчас, чтобы кнопки «Уточнить наличие» и «Избранное» сразу
 * вызывали trackEvent-заглушку с правильной формой данных.
 */
export function createTrackingEvent(
  type: TrackingEventType,
  input: EventInput = {},
  now: Date = new Date(),
): TrackingEvent {
  const event: TrackingEvent = { type, createdAt: now.toISOString() };
  if (input.productId) event.productId = input.productId;
  if (input.storeId) event.storeId = input.storeId;
  if (input.source) event.source = input.source;
  return event;
}

/** Переход к продавцу всегда несёт и товар, и магазин: без них учёт теряет смысл. */
export function createContactClick(
  productId: string,
  storeId: string,
  source?: string,
  now?: Date,
): TrackingEvent {
  return createTrackingEvent("contact_click", { productId, storeId, source }, now);
}
