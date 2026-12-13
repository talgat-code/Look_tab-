import { readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it, vi } from "vitest";
import { products, stores } from "@/data/mock";
import { buildSeedSql, mockUuid, sqlString } from "./seed";

const SEED_FILE = path.join(process.cwd(), "supabase", "seed.sql");

describe("сид Supabase", () => {
  it("supabase/seed.sql совпадает с настоящим каталогом (иначе: npm run db:seed)", async () => {
    const real =
      await vi.importActual<typeof import("@/data/mock/products")>("@/data/mock/products");
    const sql = buildSeedSql(Date.now(), real.products);
    if (process.env.UPDATE_SEED === "1") writeFileSync(SEED_FILE, sql, "utf8");
    expect(readFileSync(SEED_FILE, "utf8")).toBe(sql);
  });

  it("UUID детерминированы, уникальны и в формате v5", () => {
    expect(mockUuid("p-001")).toBe(mockUuid("p-001"));
    const ids = new Set([
      ...products.map((p) => mockUuid(p.id)),
      ...stores.map((s) => mockUuid(s.id)),
    ]);
    expect(ids.size).toBe(products.length + stores.length);
    for (const id of ids)
      expect(id).toMatch(/^[0-9a-f]{8}-[0-9a-f]{4}-5[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/);
  });

  it("строки экранируются", () => {
    expect(sqlString("Gold & Black's")).toBe("'Gold & Black''s'");
    expect(sqlString(undefined)).toBe("null");
  });
});
