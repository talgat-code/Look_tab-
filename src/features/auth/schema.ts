import { z } from "zod";
import { ru } from "@/content/ru";

const e = ru.auth.errors;

export const emailSchema = z
  .string({ error: e.email })
  .trim()
  .toLowerCase()
  .max(254, { error: e.email })
  .pipe(z.email({ error: e.email }));

/** Длина кода настраивается в Supabase (6–10 цифр); пробелы при вставке убираем. */
export const codeSchema = z
  .string({ error: e.code })
  .transform((v) => v.replace(/\s+/g, ""))
  .pipe(z.string().regex(/^\d{6,10}$/, { error: e.code }));

export const requestCodeSchema = z.object({ email: emailSchema });
export const verifyCodeSchema = z.object({ email: emailSchema, code: codeSchema });
