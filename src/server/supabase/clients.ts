import "server-only";
import { createServerClient } from "@supabase/ssr";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { cookies } from "next/headers";
import { getSupabasePublicEnv } from "./env";

/**
 * Клиенты Supabase для сервера.
 *
 * - publicClient: без cookies, роль anon. Каталог и справочники — то, что видит любой гость.
 * - userClient: с сессией пользователя из cookies (вход, профиль, избранное, кабинет).
 * - adminClient (admin.ts): секретный ключ, обходит RLS — только после своей проверки прав.
 */

let anon: SupabaseClient | null = null;

export function publicClient(): SupabaseClient {
  const env = getSupabasePublicEnv();
  if (!env) throw new Error("Supabase не настроен: нет NEXT_PUBLIC_SUPABASE_URL или ключа");
  anon ??= createClient(env.url, env.publishableKey, {
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
  });
  return anon;
}

/** Клиент с сессией текущего запроса. В Server Components запись cookies недоступна — это нормально. */
export async function userClient(): Promise<SupabaseClient> {
  const env = getSupabasePublicEnv();
  if (!env) throw new Error("Supabase не настроен: нет NEXT_PUBLIC_SUPABASE_URL или ключа");
  const store = await cookies();
  return createServerClient(env.url, env.publishableKey, {
    cookies: {
      getAll: () => store.getAll(),
      setAll(list) {
        try {
          for (const { name, value, options } of list) store.set(name, value, options);
        } catch {
          // Вызов из Server Component: сессию обновит proxy.ts на следующем запросе.
        }
      },
    },
  });
}
