/**
 * Избранное хранится как список id товаров. Сейчас — чистые функции; хранилище
 * (localStorage для гостя, таблица в БД для аккаунта) подключит этап 6.
 */
export function isFavorite(ids: readonly string[], productId: string): boolean {
  return ids.includes(productId);
}

/** Добавляет в начало списка (свежее — выше) или убирает, если уже было. */
export function toggleFavorite(ids: readonly string[], productId: string): string[] {
  return isFavorite(ids, productId) ? ids.filter((id) => id !== productId) : [productId, ...ids];
}

/** Читает сохранённое значение и отбрасывает всё, что не похоже на список строк. */
export function parseFavorites(raw: string | null): string[] {
  if (!raw) return [];
  try {
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return [...new Set(parsed.filter((item): item is string => typeof item === "string"))];
  } catch {
    return [];
  }
}
