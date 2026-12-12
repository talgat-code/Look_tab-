/**
 * Какие адреса требуют входа и куда вернуть после него. Чистые функции:
 * используются в proxy.ts, на странице входа и в тестах.
 */
export const LOGIN_PATH = "/login";

/** Приватные разделы: без сессии proxy отправляет на вход. /profile и /favorites открыты гостю. */
export const PROTECTED_PREFIXES = ["/dashboard", "/admin"] as const;

export function isProtectedPath(pathname: string): boolean {
  return PROTECTED_PREFIXES.some(
    (prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`),
  );
}

/**
 * Безопасный адрес возврата: только свой путь («/…»), без «//host» и «/\host»
 * (иначе открытый редирект на чужой сайт). Всё остальное — на главную профиля.
 */
export function safeNextPath(value: string | null | undefined, fallback = "/profile"): string {
  if (!value || value.length > 300) return fallback;
  if (!value.startsWith("/") || value.startsWith("//") || value.startsWith("/\\")) return fallback;
  if (/[\u0000-\u001f]/.test(value)) return fallback;
  if (value === LOGIN_PATH || value.startsWith(`${LOGIN_PATH}?`)) return fallback;
  return value;
}

export function loginUrl(next: string): string {
  return `${LOGIN_PATH}?next=${encodeURIComponent(next)}`;
}
