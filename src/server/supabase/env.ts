/**
 * Настройки Supabase из окружения. Публичные (URL и publishable-ключ) попадают в браузер,
 * секретный ключ — только на сервер (см. admin.ts). Без URL и ключа сайт работает на моках.
 */
export interface SupabasePublicEnv {
  url: string;
  publishableKey: string;
}

const clean = (value: string | undefined) => (value ?? "").trim();

export function getSupabasePublicEnv(): SupabasePublicEnv | null {
  const url = clean(process.env.NEXT_PUBLIC_SUPABASE_URL);
  const publishableKey = clean(process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY);
  if (!url || !publishableKey) return null;
  try {
    const parsed = new URL(url);
    if (
      parsed.protocol !== "https:" &&
      parsed.hostname !== "localhost" &&
      parsed.hostname !== "127.0.0.1"
    ) {
      return null;
    }
  } catch {
    return null;
  }
  return { url: url.replace(/\/+$/, ""), publishableKey };
}

export const isSupabaseConfigured = (): boolean => getSupabasePublicEnv() !== null;

/** Публичный адрес файла в бакете Storage. */
export function storagePublicUrl(baseUrl: string, bucket: string, path: string): string {
  const encoded = path.split("/").map(encodeURIComponent).join("/");
  return `${baseUrl}/storage/v1/object/public/${bucket}/${encoded}`;
}
