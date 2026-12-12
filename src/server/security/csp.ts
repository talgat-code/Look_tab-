/**
 * Content Security Policy. Скрипты — только свои и с nonce этого запроса ('strict-dynamic'
 * разрешает то, что они подгружают). Стили — свои и inline-атрибуты style (их ставят
 * next/image и графики; nonce для атрибутов не работает). Картинки — свои и Storage Supabase.
 */
export interface CspOptions {
  nonce: string;
  dev: boolean;
  /** https://<ref>.supabase.co или null. */
  supabaseOrigin: string | null;
  /** Сайт открыт по https: можно просить браузер поднимать http-запросы. */
  https: boolean;
}

export function buildCsp({ nonce, dev, supabaseOrigin, https }: CspOptions): string {
  const supabase = supabaseOrigin ? ` ${supabaseOrigin}` : "";
  const directives = [
    "default-src 'self'",
    `script-src 'self' 'nonce-${nonce}' 'strict-dynamic'${dev ? " 'unsafe-eval'" : ""}`,
    "style-src 'self' 'unsafe-inline'",
    `img-src 'self' blob: data:${supabase}`,
    "font-src 'self'",
    `connect-src 'self'${supabase}${dev ? " ws:" : ""}`,
    "media-src 'self'",
    "object-src 'none'",
    "base-uri 'self'",
    "form-action 'self'",
    "frame-ancestors 'none'",
    "manifest-src 'self'",
  ];
  if (https) directives.push("upgrade-insecure-requests");
  return directives.join("; ");
}

export function createNonce(): string {
  const bytes = new Uint8Array(16);
  crypto.getRandomValues(bytes);
  return btoa(String.fromCharCode(...bytes));
}

/** Заголовки для всех ответов (ставятся в next.config.ts). */
export const SECURITY_HEADERS: readonly { key: string; value: string }[] = [
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "X-Frame-Options", value: "DENY" },
  {
    key: "Permissions-Policy",
    value: "camera=(), microphone=(), geolocation=(), payment=(), usb=(), interest-cohort=()",
  },
  { key: "Cross-Origin-Opener-Policy", value: "same-origin" },
];
