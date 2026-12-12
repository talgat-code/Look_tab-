import { z } from "zod";
import { cities } from "@/config/site";
import { ru } from "@/content/ru";
import { SIZE_SYSTEMS, sortSizes } from "@/lib/sizes";

const KNOWN_SIZES = new Set(Object.values(SIZE_SYSTEMS).flat());
const CITY_SLUGS = new Set(cities.map((c) => c.slug));
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** «Мой размер»: только размеры из сеток, без повторов, по порядку. */
export const mySizesSchema = z
  .array(z.string().max(4))
  .max(20)
  .transform((sizes) => sortSizes([...new Set(sizes.filter((s) => KNOWN_SIZES.has(s)))]));

export const profileFormSchema = z.object({
  displayName: z.string().trim().max(60, { error: ru.profilePage.form.nameTooLong }),
  city: z
    .string()
    .refine((v) => v === "" || CITY_SLUGS.has(v))
    .transform((v) => (v === "" ? null : v)),
  mySizes: mySizesSchema,
});

const productIds = z.array(z.string().regex(UUID)).max(100);

/** PATCH /api/account: синхронизация избранного и «моего размера» из браузера. */
export const accountPatchSchema = z
  .object({
    favorites: z.object({ add: productIds.default([]), remove: productIds.default([]) }).optional(),
    mySizes: mySizesSchema.optional(),
  })
  .strict();

export type AccountPatch = z.infer<typeof accountPatchSchema>;
