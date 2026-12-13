import type { SupabaseClient } from "@supabase/supabase-js";
import type { Product, Store } from "@/types";
import { mockUuid } from "./seed";

/**
 * Переносит настоящий каталог бутиков (src/data/mock/products.ts) в рабочую базу:
 * - добавляет недостающие магазины; существующие обновляет, только если у них нет участников\n *   кабинета (иначе их данные мог поправить сам магазин);
 * - вставляет или обновляет вещи, их размеры, подборки и фото;
 * - скрывает (status = hidden, без удаления) вымышленные демо-вещи из первого сида.
 * Запуск: `npm run db:sync-catalog` (нужен SUPABASE_SECRET_KEY в .env.local).
 */
export interface SyncInput {
  stores: readonly Store[];
  products: readonly Product[];
  /** id демо-вещей из первого сида, которые нужно скрыть. */
  hideIds: readonly string[];
}

export interface SyncReport {
  storesAdded: number;
  storesUpdated: number;
  productsUpserted: number;
  demoHidden: number;
}

async function check<T>(label: string, query: PromiseLike<{ data: T; error: unknown }>) {
  const { data, error } = await query;
  if (error) throw new Error(`${label}: ${JSON.stringify(error)}`);
  return data;
}

export function catalogRows({ stores, products }: Omit<SyncInput, "hideIds">) {
  return {
    stores: stores.map((s) => ({
      id: mockUuid(s.id),
      slug: s.slug,
      name: s.name,
      city_slug: s.city,
      address: s.address,
      phone: s.phone,
      whatsapp: s.whatsapp,
      instagram: s.instagram ?? null,
      logo_path: s.logo ?? null,
      working_hours: s.workingHours,
      description: s.description,
      lat: s.coordinates?.lat ?? null,
      lng: s.coordinates?.lng ?? null,
      status: "approved",
    })),
    products: products.map((p) => ({
      id: mockUuid(p.id),
      slug: p.slug,
      store_id: mockUuid(p.storeId),
      title: p.title,
      description: p.description,
      category_slug: p.category,
      gender: p.gender,
      price: p.price,
      old_price: p.oldPrice ?? null,
      status: p.status,
      created_at: p.createdAt,
      updated_at: p.updatedAt,
    })),
    sizes: products.flatMap((p) =>
      p.variants.map((v, position) => ({
        product_id: mockUuid(p.id),
        size: v.size,
        color_slug: v.color,
        in_stock: v.inStock,
        position,
      })),
    ),
    styles: products.flatMap((p) =>
      p.styles.map((style) => ({ product_id: mockUuid(p.id), style_slug: style })),
    ),
    images: products.flatMap((p) =>
      p.images.map((image, position) => ({
        id: mockUuid(`${p.id}:image:${position}`),
        product_id: mockUuid(p.id),
        storage_path: image.src,
        alt: image.alt,
        caption: image.caption ?? null,
        position,
      })),
    ),
  };
}

export async function syncCatalog(db: SupabaseClient, input: SyncInput): Promise<SyncReport> {
  const rows = catalogRows(input);
  const productIds = rows.products.map((p) => p.id);

  const existing = await check(
    "stores select",
    db
      .from("stores")
      .select("id")
      .in(
        "id",
        rows.stores.map((s) => s.id),
      ),
  );
  const known = new Set((existing ?? []).map((s: { id: string }) => s.id));
  const newStores = rows.stores.filter((s) => !known.has(s.id));
  if (newStores.length > 0) await check("stores insert", db.from("stores").insert(newStores));

  // Магазин без участников кабинета никто, кроме этого скрипта, не правит: обновляем его данные.
  const members = await check(
    "store_members select",
    db
      .from("store_members")
      .select("store_id")
      .in("store_id", [...known]),
  );
  const managed = new Set((members ?? []).map((m: { store_id: string }) => m.store_id));
  const unmanaged = rows.stores.filter((s) => known.has(s.id) && !managed.has(s.id));
  for (const { id, status: _status, ...fields } of unmanaged) {
    void _status;
    await check(`stores update ${fields.slug}`, db.from("stores").update(fields).eq("id", id));
  }

  await check("products upsert", db.from("products").upsert(rows.products, { onConflict: "id" }));
  for (const table of ["product_sizes", "product_styles", "product_images"] as const) {
    await check(`${table} delete`, db.from(table).delete().in("product_id", productIds));
  }
  await check("product_sizes insert", db.from("product_sizes").insert(rows.sizes));
  await check("product_styles insert", db.from("product_styles").insert(rows.styles));
  await check("product_images insert", db.from("product_images").insert(rows.images));

  const hideIds = input.hideIds.map(mockUuid).filter((id) => !productIds.includes(id));
  const hidden = await check(
    "demo hide",
    db
      .from("products")
      .update({ status: "hidden" })
      .in("id", hideIds)
      .neq("status", "hidden")
      .select("id"),
  );

  return {
    storesAdded: newStores.length,
    storesUpdated: unmanaged.length,
    productsUpserted: rows.products.length,
    demoHidden: (hidden ?? []).length,
  };
}
