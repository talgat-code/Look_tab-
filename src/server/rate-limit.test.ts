import { describe, expect, it } from "vitest";
import { createRateLimiter, getClientIp } from "./rate-limit";

describe("createRateLimiter", () => {
  it("пропускает limit запросов за окно и блокирует следующие", () => {
    const time = 0;
    const limiter = createRateLimiter({ limit: 3, windowMs: 1000, now: () => time });
    expect(limiter.check("a").allowed).toBe(true);
    expect(limiter.check("a").allowed).toBe(true);
    expect(limiter.check("a").allowed).toBe(true);
    const blocked = limiter.check("a");
    expect(blocked.allowed).toBe(false);
    expect(blocked.retryAfterMs).toBe(1000);
  });

  it("окно скользит: после истечения старых запросов снова можно", () => {
    let time = 0;
    const limiter = createRateLimiter({ limit: 2, windowMs: 1000, now: () => time });
    limiter.check("a");
    time = 400;
    limiter.check("a");
    time = 900;
    const blocked = limiter.check("a");
    expect(blocked.allowed).toBe(false);
    expect(blocked.retryAfterMs).toBe(100);
    time = 1001;
    expect(limiter.check("a").allowed).toBe(true);
  });

  it("считает каждый ключ отдельно", () => {
    const limiter = createRateLimiter({ limit: 1, windowMs: 1000, now: () => 0 });
    expect(limiter.check("a").allowed).toBe(true);
    expect(limiter.check("b").allowed).toBe(true);
    expect(limiter.check("a").allowed).toBe(false);
  });

  it("заблокированные попытки не продлевают блокировку", () => {
    let time = 0;
    const limiter = createRateLimiter({ limit: 1, windowMs: 1000, now: () => time });
    limiter.check("a");
    for (time = 100; time < 900; time += 100) limiter.check("a");
    time = 1000;
    expect(limiter.check("a").allowed).toBe(true);
  });

  it("не разрастается: старые ключи вытесняются при достижении maxKeys", () => {
    let time = 0;
    const limiter = createRateLimiter({ limit: 1, windowMs: 1000, now: () => time, maxKeys: 3 });
    limiter.check("a");
    limiter.check("b");
    limiter.check("c");
    time = 2000;
    expect(limiter.check("d").allowed).toBe(true);
    expect(limiter.check("a").allowed).toBe(true);
  });
});

describe("getClientIp", () => {
  const headers = (map: Record<string, string>) => ({ get: (name: string) => map[name] ?? null });

  it("берёт первый адрес из x-forwarded-for", () => {
    expect(getClientIp(headers({ "x-forwarded-for": "1.2.3.4, 10.0.0.1" }))).toBe("1.2.3.4");
  });

  it("запасной вариант x-real-ip, затем unknown", () => {
    expect(getClientIp(headers({ "x-real-ip": "5.6.7.8" }))).toBe("5.6.7.8");
    expect(getClientIp(headers({}))).toBe("unknown");
  });
});
