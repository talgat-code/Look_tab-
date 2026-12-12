import type { NextRequest } from "next/server";
import { processEvents } from "@/features/tracking/process-events";
import { createRateLimiter, getClientIp } from "@/server/rate-limit";
import { currentUserId } from "@/server/supabase/session";
import { insertEvents } from "@/server/supabase/writes";
import { isSupabaseConfigured } from "@/server/supabase/env";

const MAX_BODY_BYTES = 8_000;

/** События — частые и дешёвые: лимит в памяти экземпляра (60 пачек в минуту с адреса). */
const rateLimiter = createRateLimiter({ limit: 60, windowMs: 60_000 });

/**
 * Учёт событий: card_view, favorite_add, contact_click, store_view.
 * Тело: {events: [...]} (features/tracking/schema.ts). Ответ: 204 | 400 | 413 | 429.
 */
export async function POST(request: NextRequest) {
  const text = await request.text().catch(() => "");
  if (text.length > MAX_BODY_BYTES) return new Response(null, { status: 413 });

  let body: unknown;
  try {
    body = JSON.parse(text);
  } catch {
    return new Response(null, { status: 400 });
  }

  const result = await processEvents(body, getClientIp(request.headers), {
    rateLimiter,
    save: isSupabaseConfigured()
      ? (events, userId) => insertEvents(events.map((e) => ({ ...e, userId })))
      : null,
    userId: currentUserId,
    logError: (message) => console.error(`[events] ${message}`),
  });

  return new Response(null, {
    status: result.status,
    headers:
      result.status === 429 ? { "Retry-After": String(result.retryAfterSeconds) } : undefined,
  });
}
