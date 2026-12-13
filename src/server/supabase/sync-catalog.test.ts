import { describe, expect, it, vi } from "vitest";
import { stores } from "@/data/mock";
import { products as fixtures } from "@/data/mock/fixtures";
import { catalogRows, syncCatalog } from "./sync-catalog";

// vitest.setup.ts подменяет ./products тестовым набором; синхронизируем настоящий каталог.
const real = await vi.importActual<typeof import("@/data/mock/products")>("@/data/mock/products");

describe("перенос настоящего каталога в базу", () => {
  it("строки: детерминированные id, фото из public, магазины одобрены", () => {
    const rows = catalogRows({ stores, products: real.products });
    expect(rows.products).toHaveLength(real.products.length);
    expect(rows.stores.every((s) => s.status === "approved")).toBe(true);
    expect(rows.images.every((i) => i.storage_path?.startsWith("/images/products/"))).toBe(true);
    expect(new Set(rows.products.map((p) => p.id)).size).toBe(rows.products.length);
    // Ни одна настоящая вещь не совпадает с демо-вещью, которую скрываем.
    const fixtureSlugs = new Set(fixtures.map((p) => p.slug));
    expect(real.products.some((p) => fixtureSlugs.has(p.slug))).toBe(false);
  });

  // npm run db:sync-catalog: пишет в рабочую базу из .env.local. В обычном прогоне пропускается.
  it.runIf(process.env.SYNC_CATALOG === "1")(
    "применяется к рабочей базе",
    async () => {
      process.loadEnvFile(".env.local");
      const { createClient } = await import("@supabase/supabase-js");
      const url = process.env.NEXT_PUBLIC_SUPABASE_URL ?? "";
      const secret = process.env.SUPABASE_SECRET_KEY ?? "";
      expect(url && secret, "нужны NEXT_PUBLIC_SUPABASE_URL и SUPABASE_SECRET_KEY").toBeTruthy();
      const db = createClient(url, secret, { auth: { persistSession: false } });
      const report = await syncCatalog(db, {
        stores,
        products: real.products,
        hideIds: fixtures.map((p) => p.id),
      });
      console.log("sync-catalog:", report);
      expect(report.productsUpserted).toBe(real.products.length);
    },
    60_000,
  );
});
