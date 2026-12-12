import "server-only";
import { cache } from "react";
import { getSession } from "../account/session";
import { supabaseRpc } from "../repositories/sql/rpc";
import { getSupabasePublicEnv, storagePublicUrl } from "../supabase/env";
import { createDashboardApi, type DashboardApi } from "./api";

export interface DashboardContext {
  userId: string;
  api: DashboardApi;
  /** Клиент с сессией: загрузка и удаление файлов в Storage (политики по папке магазина). */
  storage: NonNullable<Awaited<ReturnType<typeof getSession>>>["client"]["storage"];
}

/** Кабинет для вошедшего пользователя или null (гость, нет Supabase). Один раз на запрос. */
export const getDashboard = cache(async (): Promise<DashboardContext | null> => {
  const session = await getSession();
  const env = getSupabasePublicEnv();
  if (!session || !env) return null;
  const api = createDashboardApi(supabaseRpc(session.client), (path, bucket) =>
    storagePublicUrl(env.url, bucket, path),
  );
  return { userId: session.userId, api, storage: session.client.storage };
});

/** Магазин пользователя (первый по дате) или null. */
export const getMyStore = cache(async () => {
  const ctx = await getDashboard();
  if (!ctx) return null;
  const stores = await ctx.api.myStores();
  return stores[0] ?? null;
});
