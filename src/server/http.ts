/**
 * Защита от CSRF для изменяющих запросов к своим API: браузер всегда присылает Origin
 * у POST/PATCH/PUT/DELETE, и он должен совпадать с хостом сайта.
 * (Server Actions Next проверяет сам.)
 */
export function isSameOrigin(headers: Pick<Headers, "get">): boolean {
  const origin = headers.get("origin");
  if (!origin) return false;
  const host = headers.get("x-forwarded-host") ?? headers.get("host");
  if (!host) return false;
  try {
    return new URL(origin).host === host.split(",")[0]!.trim();
  } catch {
    return false;
  }
}
