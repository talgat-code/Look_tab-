export interface RateLimitResult {
  allowed: boolean;
  /** Через сколько миллисекунд можно пробовать снова (0, если allowed). */
  retryAfterMs: number;
}

export interface RateLimiter {
  check(key: string): RateLimitResult;
}

interface Options {
  /** Сколько запросов разрешено за окно. */
  limit: number;
  windowMs: number;
  now?: () => number;
  /** Сколько ключей хранить: защита памяти от переполнения (по умолчанию 10 000). */
  maxKeys?: number;
}

/**
 * Скользящее окно в памяти процесса. Годится для одного экземпляра сервера (пилот):
 * при нескольких инстансах лимит у каждого свой, после перезапуска счётчики обнуляются.
 * Этап 6: вынести в общее хранилище (Redis или таблица в БД).
 */
export function createRateLimiter({
  limit,
  windowMs,
  now = Date.now,
  maxKeys = 10_000,
}: Options): RateLimiter {
  const hits = new Map<string, number[]>();

  function prune(at: number) {
    for (const [key, times] of hits) {
      const fresh = times.filter((time) => at - time < windowMs);
      if (fresh.length === 0) hits.delete(key);
      else hits.set(key, fresh);
    }
  }

  return {
    check(key) {
      const at = now();
      if (hits.size >= maxKeys) prune(at);

      const recent = (hits.get(key) ?? []).filter((time) => at - time < windowMs);
      if (recent.length >= limit) {
        hits.set(key, recent);
        return { allowed: false, retryAfterMs: Math.max(windowMs - (at - recent[0]!), 0) };
      }
      recent.push(at);
      hits.set(key, recent);
      return { allowed: true, retryAfterMs: 0 };
    },
  };
}

/**
 * IP клиента из заголовков прокси. Без доверенного прокси заголовок подделывается:
 * это защита от случайного и простого злоупотребления, а не от целенаправленной атаки.
 */
export function getClientIp(headers: Pick<Headers, "get">): string {
  const forwarded = headers.get("x-forwarded-for")?.split(",")[0]?.trim();
  return forwarded || headers.get("x-real-ip")?.trim() || "unknown";
}
