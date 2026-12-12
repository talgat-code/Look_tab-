import { randomUUID } from "node:crypto";
import { appendLeadToFile, defaultLeadsFile, sendTelegramMessage } from "@/server/leads";
import { rateLimiter } from "@/server/limits";
import { adminRpc, insertLead } from "@/server/supabase/writes";
import type { LeadDeps } from "./process-lead";

/** По умолчанию не больше 5 заявок с одного адреса за 10 минут (LEADS_RATE_LIMIT_MAX меняет число, нужно e2e). */
const limit = () =>
  Number(process.env.LEADS_RATE_LIMIT_MAX) > 0 ? Number(process.env.LEADS_RATE_LIMIT_MAX) : 5;

/**
 * Собирает зависимости из окружения при каждом запросе: переменные можно менять без пересборки.
 *
 * - Есть SUPABASE_SECRET_KEY: заявка в таблицу leads, лимит в таблице rate_limits
 *   (общий для всех экземпляров сервера).
 * - Нет ключа: запасной вариант для разработки — data/leads.jsonl и лимит в памяти.
 * - Telegram — дополнительно, если заданы TELEGRAM_BOT_TOKEN и TELEGRAM_CHAT_ID.
 */
export function createLeadDeps(
  env: NodeJS.ProcessEnv = process.env,
  userId: string | null = null,
): LeadDeps {
  const token = env.TELEGRAM_BOT_TOKEN?.trim();
  const chatId = env.TELEGRAM_CHAT_ID?.trim();
  const useDb = adminRpc() !== null;
  const file = defaultLeadsFile();

  return {
    rateLimiter: rateLimiter("leads", { limit: limit(), windowMs: 10 * 60 * 1000 }),
    save: useDb
      ? (lead) => insertLead({ ...lead, userId })
      : (lead) => appendLeadToFile(file, lead),
    notify: token && chatId ? (text) => sendTelegramMessage({ token, chatId, text }) : null,
    dryRun: env.LEADS_DRY_RUN === "true",
    now: () => new Date(),
    newId: () => randomUUID(),
    logError: (message) => console.error(`[leads] ${message}`),
  };
}
