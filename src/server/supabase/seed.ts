import { createHash } from "node:crypto";
import { cities } from "@/config/site";
import { categories, collections, colors, products as mockProducts, stores } from "@/data/mock";
import type { Product } from "@/types";

/**
 * Сид базы из моков (src/data/mock): одни и те же демо-данные в моках и в Supabase.
 * Результат хранится в supabase/seed.sql; тест seed.test.ts проверяет, что файл
 * не разошёлся с моками, а `npm run db:seed` пересобирает его.
 */

const DAY_MS = 24 * 60 * 60 * 1000;

/** Детерминированный UUID (формат v5) из id мока: повторный сид даёт те же ключи. */
export function mockUuid(id: string): string {
  const hex = createHash("sha1").update(`looktab:${id}`).digest("hex").slice(0, 32).split("");
  hex[12] = "5";
  hex[16] = ((parseInt(hex[16]!, 16) & 0x3) | 0x8).toString(16);
  const h = hex.join("");
  return `${h.slice(0, 8)}-${h.slice(8, 12)}-${h.slice(12, 16)}-${h.slice(16, 20)}-${h.slice(20)}`;
}

/** Строка SQL в одинарных кавычках; null → NULL. */
export function sqlString(value: string | null | undefined): string {
  if (value === null || value === undefined) return "null";
  return `'${value.replaceAll("'", "''")}'`;
}

const sqlNumber = (value: number | null | undefined) =>
  value === null || value === undefined ? "null" : String(value);

/** «N дней назад» относительно момента применения сида, чтобы данные оставались свежими. */
function agoSql(iso: string, reference: number): string {
  const days = Math.max(Math.round((reference - Date.parse(iso)) / DAY_MS), 0);
  return days === 0 ? "now()" : `now() - interval '${days} days'`;
}

function values(rows: string[][]): string {
  return rows.map((row) => `  (${row.join(", ")})`).join(",\n");
}

export function buildSeedSql(
  reference: number = Date.now(),
  products: readonly Product[] = mockProducts,
): string {
  const out: string[] = [
    "-- Демо-данные LookTab. Файл сгенерирован из src/data/mock: не правьте вручную,",
    "-- запустите `npm run db:seed`. Повторное применение безопасно (on conflict do nothing).",
    "",
  ];

  out.push(
    "insert into public.cities (slug, name, available, sort) values",
    values(
      cities.map((city, i) => [
        sqlString(city.slug),
        sqlString(city.name),
        String(city.available),
        String(i),
      ]),
    ),
    "on conflict (slug) do nothing;",
    "",
  );

  out.push(
    "insert into public.categories (slug, title, size_system, sort) values",
    values(
      categories.map((c, i) => [
        sqlString(c.slug),
        sqlString(c.title),
        sqlString(c.sizeSystem),
        String(i),
      ]),
    ),
    "on conflict (slug) do nothing;",
    "",
  );

  out.push(
    "insert into public.colors (slug, title, hex, sort) values",
    values(
      colors.map((c, i) => [sqlString(c.slug), sqlString(c.title), sqlString(c.hex), String(i)]),
    ),
    "on conflict (slug) do nothing;",
    "",
  );

  out.push(
    "insert into public.styles (slug, title, description, sort) values",
    values(
      collections.map((c, i) => [
        sqlString(c.slug),
        sqlString(c.title),
        sqlString(c.description),
        String(i),
      ]),
    ),
    "on conflict (slug) do nothing;",
    "",
  );

  out.push(
    "insert into public.stores (id, slug, name, city_slug, address, phone, whatsapp, instagram, logo_path, working_hours, description, lat, lng, status) values",
    values(
      stores.map((s) => [
        sqlString(mockUuid(s.id)),
        sqlString(s.slug),
        sqlString(s.name),
        sqlString(s.city),
        sqlString(s.address),
        sqlString(s.phone),
        sqlString(s.whatsapp),
        sqlString(s.instagram),
        sqlString(s.logo),
        sqlString(s.workingHours),
        sqlString(s.description),
        sqlNumber(s.coordinates?.lat),
        sqlNumber(s.coordinates?.lng),
        "'approved'",
      ]),
    ),
    "on conflict (id) do nothing;",
    "",
  );

  out.push(
    "insert into public.products (id, slug, store_id, title, description, category_slug, gender, price, old_price, status, created_at, updated_at) values",
    values(
      products.map((p) => [
        sqlString(mockUuid(p.id)),
        sqlString(p.slug),
        sqlString(mockUuid(p.storeId)),
        sqlString(p.title),
        sqlString(p.description),
        sqlString(p.category),
        sqlString(p.gender),
        String(p.price),
        sqlNumber(p.oldPrice),
        sqlString(p.status),
        agoSql(p.createdAt, reference),
        agoSql(p.updatedAt, reference),
      ]),
    ),
    "on conflict (id) do nothing;",
    "",
  );

  out.push(
    "insert into public.product_styles (product_id, style_slug) values",
    values(
      products.flatMap((p) =>
        p.styles.map((style) => [sqlString(mockUuid(p.id)), sqlString(style)]),
      ),
    ),
    "on conflict do nothing;",
    "",
  );

  out.push(
    "insert into public.product_sizes (product_id, size, color_slug, in_stock, position) values",
    values(
      products.flatMap((p) =>
        p.variants.map((v, i) => [
          sqlString(mockUuid(p.id)),
          sqlString(v.size),
          sqlString(v.color),
          String(v.inStock),
          String(i),
        ]),
      ),
    ),
    "on conflict do nothing;",
    "",
  );

  out.push(
    "insert into public.product_images (id, product_id, storage_path, alt, caption, position) values",
    values(
      products.flatMap((p) =>
        p.images.map((image, i) => [
          sqlString(mockUuid(`${p.id}:image:${i}`)),
          sqlString(mockUuid(p.id)),
          sqlString(image.src),
          sqlString(image.alt),
          sqlString(image.caption),
          String(i),
        ]),
      ),
    ),
    "on conflict (id) do nothing;",
    "",
  );

  return out.join("\n");
}
