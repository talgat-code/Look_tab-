export interface RateLimitResult {
  allowed: boolean;
  /** Через сколько миллисекунд можно пробовать снова (0, если allowed). */
  retryAfterMs: number;
}

export interface RateLimiter {
  check(key: string): RateLimitResult | Promise<RateLimitResult>;
}

/** Лимитер в памяти: синхронный ответ (тесты и режим без базы). */
export interface MemoryRateLimiter extends RateLimiter {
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
 * С Supabase используется createDbRateLimiter (таблица rate_limits), этот — запасной.
 */
export function createRateLimiter({
  limit,
  windowMs,
  now = Date.now,
  maxKeys = 10_000,
}: Options): MemoryRateLimiter {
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

interface RpcLike {
  call<T>(fn: string, args?: Record<string, unknown>): Promise<T>;
}

interface DbOptions {
  /** Пространство ключей: «leads», «otp» и т. п. */
  scope: string;
  limit: number;
  windowMs: number;
  /** На случай недоступности базы: лимит не должен выключаться совсем. */
  fallback: RateLimiter;
  hash?: (value: string) => string;
  logError?: (message: string) => void;
}

/**
 * Общий для всех экземпляров сервера лимит: функция hit_rate_limit в Postgres
 * (фиксированное окно, атомарный upsert). Вызывается только с секретным ключом.
 * IP в базу не попадает: ключ — хеш «scope:ip».
 */
export function createDbRateLimiter(
  rpc: RpcLike,
  { scope, limit, windowMs, fallback, hash = (v) => v, logError = () => {} }: DbOptions,
): RateLimiter {
  const windowSeconds = Math.max(Math.round(windowMs / 1000), 1);
  return {
    async check(key) {
      try {
        const rows = await rpc.call<{ allowed: boolean; retry_after_seconds: number }[]>(
          "hit_rate_limit",
          { p_key: `${scope}:${hash(key)}`, p_limit: limit, p_window_seconds: windowSeconds },
        );
        const row = Array.isArray(rows) ? rows[0] : rows;
        if (!row) throw new Error("пустой ответ");
        return {
          allowed: row.allowed,
          retryAfterMs: row.allowed ? 0 : Math.max(row.retry_after_seconds, 1) * 1000,
        };
      } catch (error) {
        logError(`Лимит в базе недоступен, работает лимит в памяти: ${errorText(error)}`);
        return fallback.check(key);
      }
    },
  };
}

const errorText = (error: unknown) => (error instanceof Error ? error.message : "ошибка");
