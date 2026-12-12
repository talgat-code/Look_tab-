import { beforeAll, describe, expect, it } from "vitest";
import { createDbRateLimiter, createRateLimiter } from "./rate-limit";
import { createTestDb, type TestDb } from "./supabase/testing/pglite";

/** hit_rate_limit на настоящем Postgres: так же, как сервер вызывает его через /rpc. */
let t: TestDb;

beforeAll(async () => {
  t = await createTestDb({ seed: false });
});

function rpcAs(role: "service_role" | "anon") {
  return {
    async call<T>(fn: string, args: Record<string, unknown> = {}) {
      if (fn !== "hit_rate_limit") throw new Error(fn);
      const rows = await t.asCommit(role, null, `select * from public.hit_rate_limit($1, $2, $3)`, [
        args.p_key,
        args.p_limit,
        args.p_window_seconds,
      ]);
      return rows as T;
    },
  };
}

describe("createDbRateLimiter", () => {
  it("пропускает limit запросов и блокирует следующий с Retry-After", async () => {
    const limiter = createDbRateLimiter(rpcAs("service_role"), {
      scope: "test",
      limit: 2,
      windowMs: 60_000,
      fallback: createRateLimiter({ limit: 100, windowMs: 1000 }),
    });
    expect((await limiter.check("1.1.1.1")).allowed).toBe(true);
    expect((await limiter.check("1.1.1.1")).allowed).toBe(true);
    const blocked = await limiter.check("1.1.1.1");
    expect(blocked.allowed).toBe(false);
    expect(blocked.retryAfterMs).toBeGreaterThanOrEqual(1000);
    expect((await limiter.check("2.2.2.2")).allowed).toBe(true);
  });

  it("хранит хеш, а не IP", async () => {
    const limiter = createDbRateLimiter(rpcAs("service_role"), {
      scope: "hash",
      limit: 5,
      windowMs: 60_000,
      fallback: createRateLimiter({ limit: 5, windowMs: 1000 }),
      hash: () => "h",
    });
    await limiter.check("9.9.9.9");
    const rows = await t.db.query<{ key: string }>(
      `select key from public.rate_limits where key like 'hash:%'`,
    );
    expect(rows.rows.map((r) => r.key)).toEqual(["hash:h"]);
  });

  it("без прав (anon) база отказывает — работает запасной лимит в памяти", async () => {
    const logs: string[] = [];
    const limiter = createDbRateLimiter(rpcAs("anon"), {
      scope: "anon",
      limit: 5,
      windowMs: 60_000,
      fallback: createRateLimiter({ limit: 1, windowMs: 60_000 }),
      logError: (m) => logs.push(m),
    });
    expect((await limiter.check("ip")).allowed).toBe(true);
    expect((await limiter.check("ip")).allowed).toBe(false);
    expect(logs[0]).toContain("Лимит в базе недоступен");
  });
});
