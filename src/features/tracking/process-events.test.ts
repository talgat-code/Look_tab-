import { describe, expect, it } from "vitest";
import { createRateLimiter } from "@/server/rate-limit";
import { processEvents, type EventsDeps } from "./process-events";

function deps(overrides: Partial<EventsDeps> = {}) {
  const saved: unknown[] = [];
  const logs: string[] = [];
  const d: EventsDeps = {
    rateLimiter: createRateLimiter({ limit: 2, windowMs: 60_000, now: () => 0 }),
    save: async (events, userId) => saved.push({ events, userId }),
    userId: async () => "u1",
    logError: (m) => logs.push(m),
    ...overrides,
  };
  return { d, saved, logs };
}

const batch = { events: [{ type: "card_view", productId: "p-001" }] };

describe("processEvents", () => {
  it("пишет пачку вместе с пользователем", async () => {
    const { d, saved } = deps();
    expect(await processEvents(batch, "ip", d)).toEqual({ status: 204 });
    expect(saved).toEqual([{ events: batch.events, userId: "u1" }]);
  });

  it("невалидное тело — 400 и ничего не пишется", async () => {
    const { d, saved } = deps();
    expect(await processEvents({ events: [{ type: "hack" }] }, "ip", d)).toEqual({ status: 400 });
    expect(await processEvents("nope", "ip", d)).toEqual({ status: 400 });
    expect(saved).toHaveLength(0);
  });

  it("лимит по IP", async () => {
    const { d } = deps();
    await processEvents(batch, "ip", d);
    await processEvents(batch, "ip", d);
    expect((await processEvents(batch, "ip", d)).status).toBe(429);
  });

  it("без базы принимает и отбрасывает", async () => {
    const { d } = deps({ save: null });
    expect(await processEvents(batch, "ip", d)).toEqual({ status: 204 });
  });

  it("сбой записи не превращается в ошибку для браузера", async () => {
    const { d, logs } = deps({
      save: async () => {
        throw new Error("events: timeout");
      },
    });
    expect(await processEvents(batch, "ip", d)).toEqual({ status: 204 });
    expect(logs).toEqual(["events: timeout"]);
  });
});
