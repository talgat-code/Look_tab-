"use server";

import { revalidatePath } from "next/cache";
import { routes } from "@/config/navigation";
import { uuidSchema } from "@/features/dashboard/schema";
import { getDashboard } from "@/server/dashboard/session";
import type { AdminLead, Moderation, StoreStatus } from "@/types";

/** Действия админки. Роль admin проверяют функции в базе (require_admin), здесь — форма данных. */
async function run(
  id: string,
  action: (api: NonNullable<Awaited<ReturnType<typeof getDashboard>>>["api"]) => Promise<void>,
) {
  const ctx = await getDashboard();
  if (!ctx || !uuidSchema.safeParse(id).success) return { ok: false };
  try {
    await action(ctx.api);
    revalidatePath(routes.admin);
    revalidatePath(routes.stores);
    revalidatePath(routes.catalog);
    return { ok: true };
  } catch {
    return { ok: false };
  }
}

export async function setStoreStatus(storeId: string, status: StoreStatus) {
  if (!["pending", "approved", "blocked"].includes(status)) return { ok: false };
  return run(storeId, (api) => api.adminSetStoreStatus(storeId, status));
}

export async function setLeadStatus(leadId: string, status: AdminLead["status"]) {
  if (!["new", "approved", "rejected"].includes(status)) return { ok: false };
  return run(leadId, (api) => api.adminSetLeadStatus(leadId, status));
}

export async function setModeration(productId: string, moderation: Moderation) {
  if (!["ok", "blocked"].includes(moderation)) return { ok: false };
  return run(productId, (api) => api.adminSetModeration(productId, moderation));
}
