import "server-only";
import { userClient } from "./clients";
import { isSupabaseConfigured } from "./env";

/**
 * Кто сделал запрос. getClaims проверяет подпись JWT из cookies (ключи проекта),
 * поэтому подделать id через cookie нельзя. Без Supabase всегда гость.
 */
export async function currentUserId(): Promise<string | null> {
  if (!isSupabaseConfigured()) return null;
  try {
    const supabase = await userClient();
    const { data, error } = await supabase.auth.getClaims();
    if (error || !data) return null;
    const sub = data.claims.sub;
    return typeof sub === "string" && sub !== "" ? sub : null;
  } catch {
    return null;
  }
}
