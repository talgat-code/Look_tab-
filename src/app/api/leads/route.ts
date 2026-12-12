import type { NextRequest } from "next/server";
import { processLead } from "@/features/leads/process-lead";
import { createLeadDeps } from "@/features/leads/runtime";
import { getClientIp } from "@/server/rate-limit";
import { currentUserId } from "@/server/supabase/session";

/** Заявка занимает пару килобайт; всё, что больше, — не форма. */
const MAX_BODY_BYTES = 20_000;

/**
 * Приём заявки магазина. Тело: JSON с полями формы (см. features/leads/schema.ts).
 * Ответы: 200 {ok:true} | 400 {errors} | 413 | 429 + Retry-After | 500.
 */
export async function POST(request: NextRequest) {
  const declared = Number(request.headers.get("content-length") ?? 0);
  if (declared > MAX_BODY_BYTES) {
    return Response.json({ ok: false, code: "invalid", errors: {} }, { status: 413 });
  }

  let body: unknown;
  try {
    const text = await request.text();
    if (text.length > MAX_BODY_BYTES) {
      return Response.json({ ok: false, code: "invalid", errors: {} }, { status: 413 });
    }
    body = JSON.parse(text);
  } catch {
    return Response.json({ ok: false, code: "invalid", errors: {} }, { status: 400 });
  }

  const result = await processLead(
    body,
    getClientIp(request.headers),
    createLeadDeps(process.env, await currentUserId()),
  );
  return Response.json(result.body, {
    status: result.status,
    headers:
      result.status === 429 ? { "Retry-After": String(result.retryAfterSeconds) } : undefined,
  });
}
