import { ru } from "@/content/ru";
import type { RateLimiter } from "@/server/rate-limit";
import type { StoredLead } from "@/server/leads";
import { parseLead, type Lead, type LeadErrors } from "./schema";

/** Имя скрытого поля-ловушки. Человек его не видит и не заполняет, бот обычно заполняет. */
export const HONEYPOT_FIELD = "website";

export interface LeadDeps {
  rateLimiter: RateLimiter;
  /** Основное хранилище: таблица leads в Supabase или файл data/leads.jsonl. null — выключено. */
  save: ((lead: StoredLead) => Promise<void>) | null;
  /** Уведомление в Telegram. null — не настроено. */
  notify: ((text: string) => Promise<void>) | null;
  /** Принять заявку, но ничего не записывать и не отправлять (тесты, демонстрация). */
  dryRun: boolean;
  now: () => Date;
  newId: () => string;
  /** Куда писать диагностику; в сообщения не попадают ни тексты заявки, ни IP. */
  logError: (message: string) => void;
}

export type LeadResult =
  | { status: 200; body: { ok: true } }
  | { status: 400; body: { ok: false; code: "invalid"; errors: LeadErrors } }
  | { status: 429; body: { ok: false; code: "rate_limited" }; retryAfterSeconds: number }
  | { status: 500; body: { ok: false; code: "server" } };

export function formatTelegramText(lead: Lead): string {
  const t = ru.leads.telegram;
  return [
    t.title,
    `${t.store}: ${lead.storeName}`,
    `${t.city}: ${lead.city}`,
    `${t.contact}: ${lead.contactName}`,
    `${t.phone}: ${lead.phone}`,
    lead.instagram ? `${t.instagram}: @${lead.instagram}` : null,
    lead.message ? `${t.message}: ${lead.message}` : null,
  ]
    .filter(Boolean)
    .join("\n");
}

/**
 * Принимает заявку магазина.
 *
 * Порядок: ловушка для ботов → лимит по IP → проверка данных → запись.
 * Ловушка отвечает «успехом», чтобы бот не узнал, что его заметили.
 * Заявка считается принятой, если сохранилась хотя бы одним способом (база/файл или Telegram):
 * сбой одного канала не должен терять заявку.
 */
export async function processLead(raw: unknown, ip: string, deps: LeadDeps): Promise<LeadResult> {
  if (typeof raw !== "object" || raw === null || Array.isArray(raw)) {
    return {
      status: 400,
      body: {
        ok: false,
        code: "invalid",
        errors: { storeName: ru.leads.validation.storeNameRequired },
      },
    };
  }

  const honeypot = (raw as Record<string, unknown>)[HONEYPOT_FIELD];
  if (typeof honeypot === "string" && honeypot.trim() !== "") {
    return { status: 200, body: { ok: true } };
  }

  const limit = await deps.rateLimiter.check(ip);
  if (!limit.allowed) {
    return {
      status: 429,
      body: { ok: false, code: "rate_limited" },
      retryAfterSeconds: Math.max(Math.ceil(limit.retryAfterMs / 1000), 1),
    };
  }

  const parsed = parseLead(raw);
  if (!parsed.ok)
    return { status: 400, body: { ok: false, code: "invalid", errors: parsed.errors } };
  if (deps.dryRun) return { status: 200, body: { ok: true } };

  const lead = parsed.data;
  const record: StoredLead = {
    id: deps.newId(),
    createdAt: deps.now().toISOString(),
    storeName: lead.storeName,
    city: lead.city,
    contactName: lead.contactName,
    phone: lead.phone,
    instagram: lead.instagram ?? null,
    message: lead.message || null,
    consent: true,
  };

  const outcomes = await Promise.allSettled([
    deps.save?.(record) ?? Promise.reject(new Error("skipped")),
    deps.notify?.(formatTelegramText(lead)) ?? Promise.reject(new Error("skipped")),
  ]);

  const [file, telegram] = outcomes;
  if (deps.save && file.status === "rejected") {
    deps.logError(`Не удалось сохранить заявку: ${errorMessage(file.reason)}`);
  }
  if (deps.notify && telegram.status === "rejected") {
    deps.logError(`Не удалось отправить заявку в Telegram: ${errorMessage(telegram.reason)}`);
  }

  const saved = file.status === "fulfilled" || telegram.status === "fulfilled";
  return saved
    ? { status: 200, body: { ok: true } }
    : { status: 500, body: { ok: false, code: "server" } };
}

const errorMessage = (reason: unknown) =>
  reason instanceof Error ? reason.message : "неизвестная ошибка";
