import type { RateLimiter } from "@/server/rate-limit";
import { trackingBatchSchema, type TrackingInput } from "./schema";

export interface EventsDeps {
  rateLimiter: RateLimiter;
  /** Запись пачки. null — базы нет (моки): события принимаются и отбрасываются. */
  save: ((events: TrackingInput[], userId: string | null) => Promise<unknown>) | null;
  /** Текущий пользователь, если вошёл: для «Недавно смотрели» в профиле. */
  userId: () => Promise<string | null>;
  logError: (message: string) => void;
}

export type EventsResult =
  { status: 204 } | { status: 400 } | { status: 429; retryAfterSeconds: number };

/**
 * Приём событий учёта. Ответ всегда пустой: браузер шлёт их через sendBeacon и не ждёт.
 * Сбой записи не ломает сайт — событие теряется, ошибка пишется в журнал.
 */
export async function processEvents(
  raw: unknown,
  ip: string,
  deps: EventsDeps,
): Promise<EventsResult> {
  const parsed = trackingBatchSchema.safeParse(raw);
  if (!parsed.success) return { status: 400 };

  const limit = await deps.rateLimiter.check(ip);
  if (!limit.allowed) {
    return { status: 429, retryAfterSeconds: Math.max(Math.ceil(limit.retryAfterMs / 1000), 1) };
  }
  if (!deps.save) return { status: 204 };

  try {
    await deps.save(parsed.data.events, await deps.userId());
  } catch (error) {
    deps.logError(error instanceof Error ? error.message : "неизвестная ошибка");
  }
  return { status: 204 };
}
