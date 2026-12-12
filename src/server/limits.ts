import "server-only";
import { createDbRateLimiter, createRateLimiter, type RateLimiter } from "./rate-limit";
import { adminRpc, hashKey } from "./supabase/writes";

interface LimitSpec {
  limit: number;
  windowMs: number;
}

const memory = new Map<string, RateLimiter>();

/**
 * Лимит запросов по пространству ключей («leads», «otp-send», …).
 * С секретным ключом Supabase — общий для всех экземпляров (таблица rate_limits),
 * без него или при сбое базы — в памяти процесса.
 */
export function rateLimiter(scope: string, { limit, windowMs }: LimitSpec): RateLimiter {
  const id = `${scope}:${limit}:${windowMs}`;
  let fallback = memory.get(id);
  if (!fallback) {
    fallback = createRateLimiter({ limit, windowMs });
    memory.set(id, fallback);
  }
  const rpc = adminRpc();
  if (!rpc) return fallback;
  return createDbRateLimiter(rpc, {
    scope,
    limit,
    windowMs,
    fallback,
    hash: hashKey,
    logError: (message) => console.error(`[rate-limit] ${message}`),
  });
}
