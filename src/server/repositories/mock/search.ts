/** Нижний регистр, ё → е, лишние пробелы убраны. */
export function normalizeText(value: string): string {
  return value.toLowerCase().replaceAll("ё", "е").replace(/\s+/g, " ").trim();
}

/**
 * Грубая основа слова: у длинных слов отбрасываем два последних символа, чтобы
 * «джинсы» находили «джинсов», а «футболки» — «футболка». Заменяется
 * полнотекстовым поиском PostgreSQL, когда появится база.
 */
export function stem(token: string): string {
  return token.length > 5 ? token.slice(0, -2) : token;
}

export function tokenize(query: string): string[] {
  return normalizeText(query).split(" ").filter(Boolean).map(stem);
}

/** Все слова запроса должны встретиться в тексте. */
export function matchesText(haystack: string, query: string): boolean {
  const tokens = tokenize(query);
  if (tokens.length === 0) return true;
  const normalized = normalizeText(haystack);
  return tokens.every((token) => normalized.includes(token));
}
