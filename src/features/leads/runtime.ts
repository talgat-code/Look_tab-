import { randomUUID } from "node:crypto";
import { appendLeadToFile, defaultLeadsFile, sendTelegramMessage } from "@/server/leads";
import { createRateLimiter } from "@/server/rate-limit";
import type { LeadDeps } from "./process-lead";

/** По умолчанию не больше 5 заявок с одного адреса за 10 минут (LEADS_RATE_LIMIT_MAX меняет число, нужно e2e). */
const rateLimiter = createRateLimiter({
  limit:
    Number(process.env.LEADS_RATE_LIMIT_MAX) > 0 ? Number(process.env.LEADS_RATE_LIMIT_MAX) : 5,
  windowMs: 10 * 60 * 1000,
});

/**
 * Собирает зависимости из окружения при каждом запросе: переменные можно менять без пересборки.
 * Файл data/leads.jsonl пишется всегда (см. docs/DECISIONS.md), Telegram — если заданы
 * TELEGRAM_BOT_TOKEN и TELEGRAM_CHAT_ID.
 */
export function createLeadDeps(env: NodeJS.ProcessEnv = process.env): LeadDeps {
  const token = env.TELEGRAM_BOT_TOKEN?.trim();
  const chatId = env.TELEGRAM_CHAT_ID?.trim();
  const file = defaultLeadsFile();

  return {
    rateLimiter,
    saveToFile: (lead) => appendLeadToFile(file, lead),
    notify: token && chatId ? (text) => sendTelegramMessage({ token, chatId, text }) : null,
    dryRun: env.LEADS_DRY_RUN === "true",
    now: () => new Date(),
    newId: () => randomUUID(),
    logError: (message) => console.error(`[leads] ${message}`),
  };
}
