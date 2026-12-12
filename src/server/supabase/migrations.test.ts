import { describe, expect, it } from "vitest";
import { createTestDb } from "./testing/pglite";

describe("миграции Supabase", () => {
  it("применяются на чистой базе вместе с сидом", async () => {
    const { db } = await createTestDb();
    const { rows } = await db.query<{ n: number }>(
      "select count(*)::int as n from public.products",
    );
    expect(rows[0]!.n).toBeGreaterThan(20);
  }, 60_000);

  it("RLS включён на каждой таблице public", async () => {
    const { db } = await createTestDb({ seed: false });
    const { rows } = await db.query<{ relname: string }>(`
      select c.relname from pg_class c join pg_namespace n on n.oid = c.relnamespace
      where n.nspname = 'public' and c.relkind = 'r' and not c.relrowsecurity`);
    expect(rows.map((r) => r.relname)).toEqual([]);
  }, 60_000);
});
