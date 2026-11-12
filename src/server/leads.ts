import { appendFile, mkdir } from "node:fs/promises";
import path from "node:path";

/** Запись заявки в хранилище. Внутри один JSON на строку (JSONL). */
export interface StoredLead {
  id: string;
  createdAt: string;
  [field: string]: unknown;
}

/**
 * Дописывает заявку в файл. Только для разработки и пилота: на хостингах с read-only диском
 * или несколькими экземплярами файл не годится (этап 6: таблица в PostgreSQL).
 * IP-адрес и другие технические данные сюда не попадают.
 */
export async function appendLeadToFile(filePath: string, lead: StoredLead): Promise<void> {
  await mkdir(path.dirname(filePath), { recursive: true });
  await appendFile(filePath, `${JSON.stringify(lead)}\n`, "utf8");
}

export const defaultLeadsFile = () => path.join(process.cwd(), "data", "leads.jsonl");

interface TelegramOptions {
  token: string;
  chatId: string;
  text: string;
  fetchImpl?: typeof fetch;
  timeoutMs?: number;
}

/** Уведомление в Telegram: обычный текст без разметки, чтобы пользовательский ввод ничего не ломал. */
export async function sendTelegramMessage({
  token,
  chatId,
  text,
  fetchImpl = fetch,
  timeoutMs = 5000,
}: TelegramOptions): Promise<void> {
  const response = await fetchImpl(`https://api.telegram.org/bot${token}/sendMessage`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({
      chat_id: chatId,
      text: text.slice(0, 4000),
      disable_web_page_preview: true,
    }),
    signal: AbortSignal.timeout(timeoutMs),
  });
  if (!response.ok) {
    // Тело ответа не логируем: в нём может быть описание запроса с токеном.
    throw new Error(`Telegram ответил статусом ${response.status}`);
  }
}
