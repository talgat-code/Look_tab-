import "server-only";
import { createHmac } from "node:crypto";
import type { StoredLead } from "../leads";
import { isUuid, supabaseRpc, type RpcClient } from "../repositories/sql/rpc";
import { adminClient, getSupabaseSecretKey } from "./admin";

/**
 * Записи, которые делает сервер от своего имени (секретный ключ, роль service_role):
 * заявки, события учёта, лимит запросов. В таблицы leads/events/rate_limits
 * гость и покупатель напрямую писать не могут (RLS).
 */

/** Rpc с секретным ключом или null, если ключа нет. */
export function adminRpc(): RpcClient | null {
  const client = adminClient();
  return client ? supabaseRpc(client) : null;
}

/** HMAC с секретом сервера: ключ лимита в базе не раскрывает IP и не подбирается перебором. */
export function hashKey(value: string): string {
  return createHmac("sha256", getSupabaseSecretKey() ?? "looktab")
    .update(value)
    .digest("hex")
    .slice(0, 32);
}

export async function insertLead(lead: StoredLead & { userId?: string | null }): Promise<void> {
  const client = adminClient();
  if (!client) throw new Error("Supabase не настроен");
  const { error } = await client.from("leads").insert({
    id: lead.id,
    created_at: lead.createdAt,
    store_name: lead.storeName,
    city: lead.city,
    contact_name: lead.contactName,
    phone: lead.phone,
    instagram: lead.instagram ?? null,
    message: lead.message ?? "",
    user_id: lead.userId ?? null,
  });
  if (error) throw new Error(`leads: ${error.message}`);
}

export interface EventRow {
  type: "card_view" | "favorite_add" | "contact_click" | "store_view";
  productId?: string;
  storeId?: string;
  source?: string;
  userId?: string | null;
}

/** Пишет пачку событий. Идентификаторы не из базы (моки, «p-001») отбрасываются. */
export async function insertEvents(events: readonly EventRow[]): Promise<number> {
  const client = adminClient();
  if (!client || events.length === 0) return 0;
  const rows = events.map((e) => ({
    type: e.type,
    product_id: e.productId && isUuid(e.productId) ? e.productId : null,
    store_id: e.storeId && isUuid(e.storeId) ? e.storeId : null,
    source: e.source ?? null,
    user_id: e.userId ?? null,
  }));
  const { error } = await client.from("events").insert(rows);
  if (error) throw new Error(`events: ${error.message}`);
  return rows.length;
}
