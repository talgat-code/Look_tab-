const LOCALE = "ru-RU";
const DAY_MS = 24 * 60 * 60 * 1000;

/** Сколько календарных суток прошло между датой и «сейчас» (0 = сегодня). */
export function daysBetween(from: Date | string, now: Date = new Date()): number {
  const a = new Date(from);
  const startOf = (d: Date) => Date.UTC(d.getFullYear(), d.getMonth(), d.getDate());
  return Math.round((startOf(now) - startOf(a)) / DAY_MS);
}

/** «12 нояб.» или «12 нояб. 2025», если год не текущий. */
export function formatShortDate(date: Date | string, now: Date = new Date()): string {
  const d = new Date(date);
  const sameYear = d.getFullYear() === now.getFullYear();
  return new Intl.DateTimeFormat(LOCALE, {
    day: "numeric",
    month: "short",
    ...(sameYear ? {} : { year: "numeric" }),
  }).format(d);
}

/**
 * «сегодня», «вчера», «3 дня назад»; для давних дат — короткая дата.
 * Слова даёт Intl, поэтому в коде нет захардкоженных русских строк.
 */
export function formatRelativeDate(date: Date | string, now: Date = new Date()): string {
  const days = daysBetween(date, now);
  if (days <= 14) {
    return new Intl.RelativeTimeFormat(LOCALE, { numeric: "auto" }).format(
      -Math.max(days, 0),
      "day",
    );
  }
  return formatShortDate(date, now);
}
