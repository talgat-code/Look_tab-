import { mkdtemp, readFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { afterEach, describe, expect, it, vi } from "vitest";
import { appendLeadToFile, sendTelegramMessage } from "./leads";

const dirs: string[] = [];
afterEach(async () => {
  await Promise.all(dirs.splice(0).map((dir) => rm(dir, { recursive: true, force: true })));
});

async function tempFile() {
  const dir = await mkdtemp(path.join(tmpdir(), "looktab-leads-"));
  dirs.push(dir);
  return path.join(dir, "nested", "leads.jsonl");
}

describe("appendLeadToFile", () => {
  it("создаёт папку и пишет по одной JSON-строке на заявку", async () => {
    const file = await tempFile();
    await appendLeadToFile(file, {
      id: "1",
      createdAt: "2026-11-12T10:00:00.000Z",
      storeName: "Basis",
    });
    await appendLeadToFile(file, {
      id: "2",
      createdAt: "2026-11-12T10:05:00.000Z",
      storeName: "Dala",
    });

    const lines = (await readFile(file, "utf8")).trimEnd().split("\n");
    expect(lines).toHaveLength(2);
    expect(JSON.parse(lines[0]!)).toMatchObject({ id: "1", storeName: "Basis" });
    expect(JSON.parse(lines[1]!)).toMatchObject({ id: "2", storeName: "Dala" });
  });

  it("многострочное сообщение остаётся одной строкой файла", async () => {
    const file = await tempFile();
    await appendLeadToFile(file, { id: "1", createdAt: "x", message: "строка 1\nстрока 2" });
    const content = await readFile(file, "utf8");
    expect(content.trimEnd().split("\n")).toHaveLength(1);
    expect(JSON.parse(content).message).toBe("строка 1\nстрока 2");
  });
});

describe("sendTelegramMessage", () => {
  it("отправляет текст в нужный чат", async () => {
    const fetchImpl = vi.fn(async () => new Response("{}", { status: 200 }));
    await sendTelegramMessage({
      token: "TOKEN",
      chatId: "42",
      text: "Привет",
      fetchImpl: fetchImpl as unknown as typeof fetch,
    });
    const [url, init] = fetchImpl.mock.calls[0] as unknown as [string, RequestInit];
    expect(url).toBe("https://api.telegram.org/botTOKEN/sendMessage");
    expect(JSON.parse(init.body as string)).toMatchObject({ chat_id: "42", text: "Привет" });
  });

  it("бросает ошибку без токена и тела ответа, если Telegram отказал", async () => {
    const fetchImpl = vi.fn(async () => new Response("secret-body TOKEN", { status: 401 }));
    const promise = sendTelegramMessage({
      token: "TOKEN",
      chatId: "42",
      text: "x",
      fetchImpl: fetchImpl as unknown as typeof fetch,
    });
    await expect(promise).rejects.toThrow("401");
    await expect(promise).rejects.not.toThrow(/TOKEN|secret/);
  });

  it("обрезает слишком длинный текст до лимита Telegram", async () => {
    const fetchImpl = vi.fn(async () => new Response("{}", { status: 200 }));
    await sendTelegramMessage({
      token: "t",
      chatId: "1",
      text: "я".repeat(5000),
      fetchImpl: fetchImpl as unknown as typeof fetch,
    });
    const init = (fetchImpl.mock.calls[0] as unknown as [string, RequestInit])[1];
    expect(JSON.parse(init.body as string).text).toHaveLength(4000);
  });
});
