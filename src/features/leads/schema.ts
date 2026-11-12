import { z } from "zod";
import { ru } from "@/content/ru";
import { normalizeInstagramHandle } from "@/lib/instagram";
import { normalizeKzPhone } from "@/lib/phone";

const v = ru.leads.validation;

/**
 * Схема заявки магазина. Одна и та же на клиенте (быстрая подсказка) и на сервере (источник
 * истины): клиенту нельзя доверять. Вход — строки из формы, выход — нормализованные данные.
 */
export const leadSchema = z.object({
  storeName: z
    .string({ error: v.storeNameRequired })
    .trim()
    .min(1, v.storeNameRequired)
    .max(100, v.storeNameTooLong),
  city: z.string({ error: v.cityRequired }).trim().min(1, v.cityRequired).max(60, v.cityTooLong),
  contactName: z
    .string({ error: v.contactNameRequired })
    .trim()
    .min(1, v.contactNameRequired)
    .max(100, v.contactNameTooLong),
  phone: z
    .string({ error: v.phoneInvalid })
    .trim()
    .refine((value) => normalizeKzPhone(value) !== null, { message: v.phoneInvalid })
    .transform((value) => normalizeKzPhone(value) as string),
  instagram: z
    .string({ error: v.instagramInvalid })
    .trim()
    .default("")
    .refine((value) => normalizeInstagramHandle(value) !== null, { message: v.instagramInvalid })
    .transform((value) => normalizeInstagramHandle(value) ?? undefined),
  message: z.string({ error: v.messageTooLong }).trim().max(1000, v.messageTooLong).default(""),
  consent: z.literal(true, { error: v.consentRequired }),
});

export type LeadFieldName = keyof z.input<typeof leadSchema>;
export type LeadInput = z.input<typeof leadSchema>;
export type Lead = z.output<typeof leadSchema>;
export type LeadErrors = Partial<Record<LeadFieldName, string>>;

export const LEAD_FIELD_ORDER: readonly LeadFieldName[] = [
  "storeName",
  "city",
  "contactName",
  "phone",
  "instagram",
  "message",
  "consent",
];

export type ParseLeadResult = { ok: true; data: Lead } | { ok: false; errors: LeadErrors };

/** Проверяет заявку; ошибки возвращаются по одному сообщению на поле. */
export function parseLead(input: unknown): ParseLeadResult {
  const result = leadSchema.safeParse(input);
  if (result.success) return { ok: true, data: result.data };

  const errors: LeadErrors = {};
  for (const issue of result.error.issues) {
    const field = issue.path[0];
    if (typeof field === "string" && !(field in errors)) {
      errors[field as LeadFieldName] = issue.message;
    }
  }
  // Неизвестная форма данных (не объект): сообщаем о согласии как о первом обязательном шаге.
  if (Object.keys(errors).length === 0) errors.storeName = v.storeNameRequired;
  return { ok: false, errors };
}
