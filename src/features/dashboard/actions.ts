"use server";

import { randomUUID } from "node:crypto";
import { headers } from "next/headers";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { routes } from "@/config/navigation";
import { ru } from "@/content/ru";
import { sniffImage } from "@/features/media/image-check";
import { getDashboard, getMyStore } from "@/server/dashboard/session";
import { rateLimiter } from "@/server/limits";
import { getClientIp } from "@/server/rate-limit";
import type { DashboardProduct, ProductStatus } from "@/types";
import { productInputSchema, registerStoreSchema, storeSettingsSchema, uuidSchema } from "./schema";

const d = ru.dashboard;

type Fail = { ok: false; error: string; fieldErrors?: Record<string, string> };
export type ProductResult = { ok: true; product: DashboardProduct } | Fail;

function firstErrors(issues: readonly { path: PropertyKey[]; message: string }[]) {
  const out: Record<string, string> = {};
  for (const issue of issues) {
    const key = String(issue.path[0] ?? "form");
    out[key] ??= issue.message;
  }
  return out;
}

/** Кабинет и магазин текущего пользователя; storeId никогда не берётся из запроса. */
async function context() {
  const ctx = await getDashboard();
  const store = ctx ? await getMyStore() : null;
  if (!ctx || !store) return null;
  return { ...ctx, store };
}

function refresh(slug?: string) {
  revalidatePath(routes.dashboard, "layout");
  revalidatePath(routes.catalog);
  revalidatePath(routes.stores);
  if (slug) revalidatePath(routes.product(slug));
}

// ───────────────────────── Регистрация ─────────────────────────

export interface RegisterState {
  errors?: Record<string, string>;
}

export async function registerStore(_prev: RegisterState, form: FormData): Promise<RegisterState> {
  const ctx = await getDashboard();
  if (!ctx) redirect(routes.login(routes.dashboard));

  const parsed = registerStoreSchema.safeParse({
    storeName: form.get("storeName"),
    city: form.get("city"),
    address: form.get("address") ?? "",
    contactName: form.get("contactName"),
    phone: form.get("phone"),
    instagram: form.get("instagram") ?? "",
    message: form.get("message") ?? "",
    consent: form.get("consent") === "on",
  });
  if (!parsed.success) return { errors: firstErrors(parsed.error.issues) };

  const limit = await rateLimiter("store-register", { limit: 5, windowMs: 60 * 60 * 1000 }).check(
    getClientIp(await headers()),
  );
  if (!limit.allowed) return { errors: { form: d.register.rateLimited } };

  const v = parsed.data;
  try {
    await ctx.api.registerStore({
      name: v.storeName,
      city: v.city,
      address: v.address,
      phone: v.phone,
      instagram: v.instagram ?? null,
      contactName: v.contactName,
      message: v.message,
    });
  } catch (error) {
    const exists = error instanceof Error && /already/.test(error.message);
    return { errors: { form: exists ? d.register.exists : d.register.failed } };
  }
  revalidatePath(routes.profile);
  redirect(routes.dashboard);
}

// ───────────────────────── Товары ─────────────────────────

export async function saveProduct(productId: string | null, raw: unknown): Promise<ProductResult> {
  const ctx = await context();
  if (!ctx) return { ok: false, error: d.editor.errors.server };
  if (productId !== null && !uuidSchema.safeParse(productId).success) {
    return { ok: false, error: d.editor.errors.server };
  }
  const parsed = productInputSchema.safeParse(raw);
  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message ?? d.editor.errors.server,
      fieldErrors: firstErrors(parsed.error.issues),
    };
  }
  try {
    const product = await ctx.api.saveProduct(ctx.store.id, productId, parsed.data);
    refresh(product.slug);
    return { ok: true, product };
  } catch {
    return { ok: false, error: d.editor.errors.server };
  }
}

async function productAction(
  productId: string,
  run: (ctx: NonNullable<Awaited<ReturnType<typeof context>>>) => Promise<DashboardProduct>,
): Promise<ProductResult> {
  const ctx = await context();
  if (!ctx || !uuidSchema.safeParse(productId).success) {
    return { ok: false, error: d.products.failed };
  }
  try {
    const product = await run(ctx);
    refresh(product.slug);
    return { ok: true, product };
  } catch {
    return { ok: false, error: d.products.failed };
  }
}

export async function setVariantStock(
  productId: string,
  size: string,
  color: string,
  inStock: boolean,
): Promise<ProductResult> {
  if (size.length > 10 || color.length > 60 || typeof inStock !== "boolean") {
    return { ok: false, error: d.products.failed };
  }
  return productAction(productId, (ctx) =>
    ctx.api.setVariantStock(productId, size, color, inStock),
  );
}

export async function setProductStatus(
  productId: string,
  status: ProductStatus,
): Promise<ProductResult> {
  if (!["active", "sold_out", "hidden"].includes(status)) {
    return { ok: false, error: d.products.failed };
  }
  return productAction(productId, (ctx) => ctx.api.setStatus(productId, status));
}

export async function deleteProduct(productId: string): Promise<{ ok: boolean }> {
  const ctx = await context();
  if (!ctx || !uuidSchema.safeParse(productId).success) return { ok: false };
  try {
    const paths = await ctx.api.deleteProduct(productId);
    const files = paths.filter((p) => !p.startsWith("/"));
    if (files.length > 0) await ctx.storage.from("product-images").remove(files);
    refresh();
    return { ok: true };
  } catch {
    return { ok: false };
  }
}

export async function confirmStock(): Promise<{ ok: boolean; count: number }> {
  const ctx = await context();
  if (!ctx) return { ok: false, count: 0 };
  try {
    const count = await ctx.api.confirmStock(ctx.store.id);
    refresh();
    return { ok: true, count };
  } catch {
    return { ok: false, count: 0 };
  }
}

// ───────────────────────── Фото ─────────────────────────

/** Фото уже сжато в браузере (WebP до 1600px); с запасом под лимит Server Action в 1 МБ. */
const MAX_PHOTO_BYTES = 950_000;

async function readWebp(file: FormDataEntryValue | null): Promise<Uint8Array | string> {
  const e = d.editor.errors;
  if (!(file instanceof File)) return e.photoType;
  if (file.size > MAX_PHOTO_BYTES) return e.photoTooBig;
  const bytes = new Uint8Array(await file.arrayBuffer());
  return sniffImage(bytes) === "webp" ? bytes : e.photoType;
}

export async function uploadProductPhoto(
  productId: string,
  form: FormData,
): Promise<ProductResult> {
  const ctx = await context();
  if (!ctx || !uuidSchema.safeParse(productId).success) {
    return { ok: false, error: d.editor.errors.photoFailed };
  }
  const bytes = await readWebp(form.get("photo"));
  if (typeof bytes === "string") return { ok: false, error: bytes };
  const alt = String(form.get("alt") ?? "").slice(0, 200);

  // Папка товара: политика Storage пускает только участников магазина.
  const path = `${ctx.store.id}/${productId}/${randomUUID()}.webp`;
  const bucket = ctx.storage.from("product-images");
  const { error } = await bucket.upload(path, bytes, {
    contentType: "image/webp",
    cacheControl: "31536000",
    upsert: false,
  });
  if (error) return { ok: false, error: d.editor.errors.photoFailed };

  try {
    const product = await ctx.api.addImage(productId, path, alt);
    refresh(product.slug);
    return { ok: true, product };
  } catch (err) {
    await bucket.remove([path]);
    const tooMany = err instanceof Error && /too many/.test(err.message);
    return {
      ok: false,
      error: tooMany ? d.editor.errors.tooManyPhotos : d.editor.errors.photoFailed,
    };
  }
}

export async function removeProductPhoto(
  productId: string,
  imageId: string,
): Promise<ProductResult> {
  if (!uuidSchema.safeParse(imageId).success) return { ok: false, error: d.products.failed };
  return productAction(productId, async (ctx) => {
    const path = await ctx.api.removeImage(imageId);
    if (path && !path.startsWith("/")) await ctx.storage.from("product-images").remove([path]);
    const product = await ctx.api.product(productId);
    if (!product) throw new Error("not found");
    return product;
  });
}

export async function reorderProductPhotos(
  productId: string,
  ids: string[],
): Promise<ProductResult> {
  if (ids.length > 8 || !ids.every((id) => uuidSchema.safeParse(id).success)) {
    return { ok: false, error: d.products.failed };
  }
  return productAction(productId, (ctx) => ctx.api.reorderImages(productId, ids));
}

// ───────────────────────── Настройки магазина ─────────────────────────

export interface SettingsState {
  status: "idle" | "saved" | "error";
  errors?: Record<string, string>;
}

export async function saveStoreSettings(
  _prev: SettingsState,
  form: FormData,
): Promise<SettingsState> {
  const ctx = await context();
  if (!ctx) return { status: "error", errors: { form: d.settings.failed } };
  const parsed = storeSettingsSchema.safeParse(Object.fromEntries(form));
  if (!parsed.success) {
    return {
      status: "error",
      errors: { form: d.settings.failed, ...firstErrors(parsed.error.issues) },
    };
  }
  try {
    const store = await ctx.api.updateStore(ctx.store.id, parsed.data);
    refresh();
    revalidatePath(routes.store(store.slug));
    return { status: "saved" };
  } catch {
    return { status: "error", errors: { form: d.settings.failed } };
  }
}

export async function uploadStoreLogo(form: FormData): Promise<{ ok: boolean; url?: string }> {
  const ctx = await context();
  if (!ctx) return { ok: false };
  const bytes = await readWebp(form.get("logo"));
  if (typeof bytes === "string") return { ok: false };
  const path = `${ctx.store.id}/logo-${randomUUID()}.webp`;
  const bucket = ctx.storage.from("product-images");
  const { error } = await bucket.upload(path, bytes, { contentType: "image/webp", upsert: false });
  if (error) return { ok: false };
  try {
    const store = await ctx.api.updateStore(ctx.store.id, { logoPath: path });
    const old = ctx.store.logo;
    const marker = `/product-images/${ctx.store.id}/logo-`;
    if (old?.includes(marker)) {
      await bucket.remove([
        decodeURIComponent(old.slice(old.indexOf(marker) + "/product-images/".length)),
      ]);
    }
    refresh();
    revalidatePath(routes.store(store.slug));
    return { ok: true, url: store.logo };
  } catch {
    await bucket.remove([path]);
    return { ok: false };
  }
}
