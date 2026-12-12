import "server-only";
import { cache } from "react";
import type { SupabaseClient } from "@supabase/supabase-js";
import { supabaseRpc } from "../repositories/sql/rpc";
import { userClient } from "../supabase/clients";
import { getSupabasePublicEnv, storagePublicUrl } from "../supabase/env";
import { createAccountApi, type AccountApi } from "./api";

export interface Session {
  userId: string;
  email: string | null;
  client: SupabaseClient;
  api: AccountApi;
}

/**
 * Сессия текущего запроса (одна на рендер благодаря cache). getClaims проверяет подпись JWT,
 * поэтому id пользователя нельзя подделать cookie. Без Supabase — всегда гость (null).
 */
export const getSession = cache(async (): Promise<Session | null> => {
  const env = getSupabasePublicEnv();
  if (!env) return null;
  try {
    const client = await userClient();
    const { data, error } = await client.auth.getClaims();
    const sub = data?.claims.sub;
    if (error || typeof sub !== "string" || sub === "") return null;
    const email = typeof data?.claims.email === "string" ? data.claims.email : null;
    const api = createAccountApi(supabaseRpc(client), {
      email,
      avatarUrl: (path) => storagePublicUrl(env.url, "avatars", path),
    });
    return { userId: sub, email, client, api };
  } catch {
    return null;
  }
});

/** Профиль вошедшего или null (гость, сбой базы). */
export const getCurrentProfile = cache(async () => {
  const session = await getSession();
  if (!session) return null;
  try {
    return await session.api.profile();
  } catch {
    return null;
  }
});
