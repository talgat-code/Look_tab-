import { describe, expect, it, vi } from "vitest";
import { createRateLimiter } from "@/server/rate-limit";
import { HONEYPOT_FIELD, formatTelegramText, processLead, type LeadDeps } from "./process-lead";

const valid = {
  storeName: "Basis",
  city: "Алматы",
  contactName: "Айгерим",
  phone: "+7 (701) 123-45-67",
  instagram: "@basis.almaty",
  message: "Хотим подключиться",
  consent: true,
};

function makeDeps(overrides: Partial<LeadDeps> = {}) {
  const saved: unknown[] = [];
  const notified: string[] = [];
  const logs: string[] = [];
  const deps: LeadDeps = {
    rateLimiter: createRateLimiter({ limit: 3, windowMs: 60_000, now: () => 0 }),
    saveToFile: async (lead) => {
      saved.push(lead);
    },
    notify: async (text) => {
      notified.push(text);
    },
    dryRun: false,
    now: () => new Date("2026-11-12T10:00:00.000Z"),
    newId: () => "lead-1",
    logError: (message) => logs.push(message),
    ...overrides,
  };
  return { deps, saved, notified, logs };
}

describe("processLead: успех", () => {
  it("пишет заявку в файл и уведомляет Telegram", async () => {
    const { deps, saved, notified } = makeDeps();
    const result = await processLead(valid, "1.1.1.1", deps);
    expect(result).toEqual({ status: 200, body: { ok: true } });
    expect(saved).toEqual([
      {
        id: "lead-1",
        createdAt: "2026-11-12T10:00:00.000Z",
        storeName: "Basis",
        city: "Алматы",
        contactName: "Айгерим",
        phone: "+77011234567",
        instagram: "basis.almaty",
        message: "Хотим подключиться",
        consent: true,
      },
    ]);
    expect(notified).toHaveLength(1);
    expect(notified[0]).toContain("Basis");
    expect(notified[0]).toContain("+77011234567");
    expect(notified[0]).toContain("@basis.almaty");
  });

  it("не записывает IP-адрес", async () => {
    const { deps, saved } = makeDeps();
    await processLead(valid, "203.0.113.7", deps);
    expect(JSON.stringify(saved)).not.toContain("203.0.113.7");
  });

  it("работает без Telegram: достаточно файла", async () => {
    const { deps, saved } = makeDeps({ notify: null });
    expect((await processLead(valid, "ip", deps)).status).toBe(200);
    expect(saved).toHaveLength(1);
  });

  it("dryRun принимает заявку, но ничего не пишет и не отправляет", async () => {
    const { deps, saved, notified } = makeDeps({ dryRun: true });
    expect((await processLead(valid, "ip", deps)).status).toBe(200);
    expect(saved).toHaveLength(0);
    expect(notified).toHaveLength(0);
  });

  it("dryRun всё равно проверяет данные", async () => {
    const { deps } = makeDeps({ dryRun: true });
    expect((await processLead({ ...valid, phone: "1" }, "ip", deps)).status).toBe(400);
  });
});

describe("processLead: отказоустойчивость", () => {
  it("сбой файла не теряет заявку, если ушло в Telegram", async () => {
    const { deps, notified, logs } = makeDeps({
      saveToFile: async () => {
        throw new Error("EROFS: read-only file system");
      },
    });
    expect((await processLead(valid, "ip", deps)).status).toBe(200);
    expect(notified).toHaveLength(1);
    expect(logs.join(" ")).toContain("EROFS");
  });

  it("сбой Telegram не мешает, если файл записан", async () => {
    const { deps, saved } = makeDeps({
      notify: async () => {
        throw new Error("Telegram ответил статусом 401");
      },
    });
    expect((await processLead(valid, "ip", deps)).status).toBe(200);
    expect(saved).toHaveLength(1);
  });

  it("если не сохранилось нигде — 500, а не ложный успех", async () => {
    const { deps } = makeDeps({
      saveToFile: async () => {
        throw new Error("disk");
      },
      notify: null,
    });
    expect(await processLead(valid, "ip", deps)).toEqual({
      status: 500,
      body: { ok: false, code: "server" },
    });
  });

  it("если нет ни одного канала записи — 500", async () => {
    const { deps } = makeDeps({ saveToFile: null, notify: null });
    expect((await processLead(valid, "ip", deps)).status).toBe(500);
  });

  it("в журнал ошибок не попадают данные заявки", async () => {
    const { deps, logs } = makeDeps({
      saveToFile: async () => {
        throw new Error("boom");
      },
      notify: null,
    });
    await processLead(valid, "ip", deps);
    expect(logs.join(" ")).not.toContain("Basis");
    expect(logs.join(" ")).not.toContain("+7701");
  });
});

describe("processLead: защита", () => {
  it("заполненная ловушка: ответ «успех», но ничего не сохранено", async () => {
    const { deps, saved, notified } = makeDeps();
    const result = await processLead({ ...valid, [HONEYPOT_FIELD]: "http://spam" }, "ip", deps);
    expect(result).toEqual({ status: 200, body: { ok: true } });
    expect(saved).toHaveLength(0);
    expect(notified).toHaveLength(0);
  });

  it("пустая ловушка не мешает", async () => {
    const { deps } = makeDeps();
    expect((await processLead({ ...valid, [HONEYPOT_FIELD]: "" }, "ip", deps)).status).toBe(200);
  });

  it("лимит по IP: после трёх заявок — 429 с Retry-After", async () => {
    const { deps, saved } = makeDeps();
    for (let i = 0; i < 3; i++) await processLead(valid, "9.9.9.9", deps);
    const blocked = await processLead(valid, "9.9.9.9", deps);
    expect(blocked).toMatchObject({ status: 429, body: { code: "rate_limited" } });
    expect(blocked.status === 429 && blocked.retryAfterSeconds).toBe(60);
    expect(saved).toHaveLength(3);
    // Другой IP не затронут.
    expect((await processLead(valid, "8.8.8.8", deps)).status).toBe(200);
  });

  it("невалидные заявки тоже расходуют лимит", async () => {
    const { deps } = makeDeps();
    for (let i = 0; i < 3; i++) await processLead({ ...valid, phone: "" }, "7.7.7.7", deps);
    expect((await processLead(valid, "7.7.7.7", deps)).status).toBe(429);
  });
});

describe("processLead: валидация", () => {
  it("возвращает ошибки по полям", async () => {
    const { deps, saved } = makeDeps();
    const result = await processLead({ ...valid, storeName: "", consent: false }, "ip", deps);
    expect(result.status).toBe(400);
    expect(result.status === 400 && Object.keys(result.body.errors).sort()).toEqual([
      "consent",
      "storeName",
    ]);
    expect(saved).toHaveLength(0);
  });

  it("не-объект: 400", async () => {
    const { deps } = makeDeps();
    for (const junk of [null, "x", 5, []]) {
      expect((await processLead(junk, "ip", deps)).status).toBe(400);
    }
  });

  it("не вызывает внешние каналы при ошибке данных", async () => {
    const notify = vi.fn();
    const { deps } = makeDeps({ notify });
    await processLead({ ...valid, phone: "1" }, "ip", deps);
    expect(notify).not.toHaveBeenCalled();
  });
});

describe("formatTelegramText", () => {
  it("не включает пустые необязательные поля", () => {
    const text = formatTelegramText({
      storeName: "Basis",
      city: "Алматы",
      contactName: "Айгерим",
      phone: "+77011234567",
      instagram: undefined,
      message: "",
      consent: true,
    });
    expect(text).not.toContain("Instagram");
    expect(text.split("\n")).toHaveLength(5);
  });
});
