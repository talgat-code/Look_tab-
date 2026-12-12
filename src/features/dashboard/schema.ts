import { z } from "zod";
import { cities } from "@/config/site";
import { ru } from "@/content/ru";
import { leadSchema } from "@/features/leads/schema";
import { normalizeInstagramHandle } from "@/lib/instagram";
import { normalizeKzPhone } from "@/lib/phone";

const e = ru.dashboard.editor.errors;
const CITY_SLUGS = new Set(cities.map((c) => c.slug));
const SLUG = /^[a-z0-9-]{1,60}$/;

/** Регистрация магазина: поля заявки + город из списка и адрес. */
export const registerStoreSchema = leadSchema.omit({ city: true }).extend({
  city: z.string().refine((v) => CITY_SLUGS.has(v), { message: ru.leads.validation.cityRequired }),
  address: z.string().trim().max(200).default(""),
});

const price = z.coerce
  .number({ error: e.price })
  .int({ error: e.price })
  .min(0, { error: e.price })
  .max(100_000_000, { error: e.price });

/** Товар из формы кабинета. Существование категории, стилей и цветов проверяет база (FK). */
export const productInputSchema = z
  .object({
    title: z.string().trim().min(1, { error: e.title }).max(120, { error: e.title }),
    description: z.string().trim().max(2000, { error: e.description }).default(""),
    category: z.string().regex(SLUG, { error: e.category }),
    gender: z.enum(["women", "men", "unisex"]),
    price,
    oldPrice: z.union([z.literal("").transform(() => null), price, z.null()]).default(null),
    status: z.enum(["active", "sold_out", "hidden"]).default("active"),
    styles: z.array(z.string().regex(SLUG)).max(8).default([]),
    variants: z
      .array(
        z.object({
          size: z.string().trim().min(1).max(10),
          color: z.string().regex(SLUG),
          inStock: z.boolean().default(true),
        }),
      )
      .min(1, { error: e.variants })
      .max(120),
  })
  .refine((p) => p.oldPrice === null || p.oldPrice > p.price, {
    path: ["oldPrice"],
    error: e.oldPrice,
  });

export type ProductFormInput = z.input<typeof productInputSchema>;

const optionalPhone = z
  .string()
  .trim()
  .refine((v) => v === "" || normalizeKzPhone(v) !== null, {
    message: ru.leads.validation.phoneInvalid,
  })
  .transform((v) => (v === "" ? "" : (normalizeKzPhone(v) as string)));

export const storeSettingsSchema = z.object({
  name: z.string().trim().min(1).max(100),
  address: z.string().trim().max(200),
  phone: optionalPhone,
  whatsapp: optionalPhone.transform((v) => v.replace(/^\+/, "")),
  instagram: z
    .string()
    .trim()
    .refine((v) => normalizeInstagramHandle(v) !== null, {
      message: ru.leads.validation.instagramInvalid,
    })
    .transform((v) => normalizeInstagramHandle(v) ?? null),
  workingHours: z.string().trim().max(100),
  description: z.string().trim().max(1000),
});

export const uuidSchema = z.uuid();
