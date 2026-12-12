import { randomUUID } from "node:crypto";
import { appendLeadToFile, defaultLeadsFile, sendTelegramMessage } from "@/server/leads";
import { createDbRateLimiter, createRateLimiter, type RateLimiter } from "@/server/rate-limit";
import { adminRpc, hashKey, insertLead } from "@/server/supabase/writes";
import type { LeadDeps } from "./process-lead";

const WINDOW_MS = 10 * 60 * 1000;

/** По умолчанию не больше 5 заявок с одного адреса за 10 минут (LEADS_RATE_LIMIT_MAX меняет число, нужно e2e). */
const limit = () =>
  Number(process.env.LEADS_RATE_LIMIT_MAX) > 0 ? Number(process.env.LEADS_RATE_LIMIT_MAX) : 5;

const memoryLimiter = createRateLimiter({ limit: limit(), windowMs: WINDOW_MS });

const logError = (message: string) => console.error(`[leads] ${message}`);

function rateLimiter(): RateLimiter {
  const rpc = adminRpc();
  if (!rpc) return memoryLimiter;
  return createDbRateLimiter(rpc, {
    scope: "leads",
    limit: limit(),
    windowMs: WINDOW_MS,
    fallback: memoryLimiter,
    hash: hashKey,
    logError,
  });
}

/**
 * Собирает зависимости из окружения при каждом запросе: переменные можно менять без пересборки.
 *
 * - Есть SUPABASE_SECRET_KEY: заявка в таблицу leads, лимит в таблице rate_limits
 *   (общий для всех экземпляров сервера).
 * - Нет ключа: запасной вариант для разработки — data/leads.jsonl и лимит в памяти.
 * - Telegram — дополнительно, если заданы TELEGRAM_BOT_TOKEN и TELEGRAM_CHAT_ID.
 */
export function createLeadDeps(env: NodeJS.ProcessEnv = process.env): LeadDeps {
  const token = env.TELEGRAM_BOT_TOKEN?.trim();
  const chatId = env.TELEGRAM_CHAT_ID?.trim();
  const useDb = adminRpc() !== null;
  const file = defaultLeadsFile();

  return {
    rateLimiter: rateLimiter(),
    save: useDb ? (lead) => insertLead(lead) : (lead) => appendLeadToFile(file, lead),
    notify: token && chatId ? (text) => sendTelegramMessage({ token, chatId, text }) : null,
    dryRun: env.LEADS_DRY_RUN === "true",
    now: () => new Date(),
    newId: () => randomUUID(),
    logError,
  };
}
