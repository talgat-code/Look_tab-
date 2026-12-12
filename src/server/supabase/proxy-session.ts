import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { getSupabasePublicEnv } from "./env";

/**
 * Обновление сессии Supabase в proxy.ts: токен в cookies продлевается здесь,
 * потому что Server Components писать cookies не могут.
 * Возвращает ответ (с обновлёнными cookies) и id пользователя, если он вошёл.
 */
export async function refreshSession(
  request: NextRequest,
  requestHeaders: Headers,
): Promise<{ response: NextResponse; userId: string | null }> {
  const env = getSupabasePublicEnv();
  let response = NextResponse.next({ request: { headers: requestHeaders } });
  if (!env) return { response, userId: null };

  // Без cookie сессии нечего обновлять: гость не платит сетевым запросом.
  const hasSession = request.cookies.getAll().some((c) => c.name.startsWith("sb-"));
  if (!hasSession) return { response, userId: null };

  const supabase = createServerClient(env.url, env.publishableKey, {
    cookies: {
      getAll: () => request.cookies.getAll(),
      setAll(list) {
        for (const { name, value } of list) request.cookies.set(name, value);
        response = NextResponse.next({ request: { headers: requestHeaders } });
        for (const { name, value, options } of list) response.cookies.set(name, value, options);
      },
    },
  });

  try {
    const { data } = await supabase.auth.getClaims();
    const sub = data?.claims.sub;
    return { response, userId: typeof sub === "string" && sub ? sub : null };
  } catch {
    return { response, userId: null };
  }
}
