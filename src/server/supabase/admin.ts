import "server-only";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { getSupabasePublicEnv } from "./env";

/**
 * Клиент с секретным ключом (роль service_role, обходит RLS). Только сервер: модуль помечен
 * server-only, импорт из клиентского кода ломает сборку. Использовать лишь после собственной
 * проверки прав (zod → кто пользователь → можно ли ему) — в Server Actions и route handlers.
 */
let admin: SupabaseClient | null = null;

export function getSupabaseSecretKey(): string | null {
  const key = (process.env.SUPABASE_SECRET_KEY ?? "").trim();
  return key === "" ? null : key;
}

export function adminClient(): SupabaseClient | null {
  const env = getSupabasePublicEnv();
  const secret = getSupabaseSecretKey();
  if (!env || !secret) return null;
  admin ??= createClient(env.url, secret, {
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
  });
  return admin;
}
