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
 * «сегодня», «вчера», «2 дня назад», «3 недели назад», «2 месяца назад».
 * Слова даёт Intl, поэтому в коде нет захардкоженных русских строк.
 * «Вчера» и «сегодня» — идиомы; дальше всегда числом («2 дня», а не «позавчера»).
 */
export function formatRelativeDate(date: Date | string, now: Date = new Date()): string {
  const days = Math.max(daysBetween(date, now), 0);
  const auto = new Intl.RelativeTimeFormat(LOCALE, { numeric: "auto" });
  const always = new Intl.RelativeTimeFormat(LOCALE, { numeric: "always" });
  if (days <= 1) return auto.format(-days, "day");
  if (days < 14) return always.format(-days, "day");
  if (days < 30) return always.format(-Math.floor(days / 7), "week");
  if (days < 365) return always.format(-Math.floor(days / 30), "month");
  return always.format(-Math.floor(days / 365), "year");
}
