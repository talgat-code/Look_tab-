const NBSP = " ";
export const TENGE_SIGN = "₸";

/**
 * 20000 → "20 000 ₸". Разделители — неразрывные пробелы (U+00A0), чтобы цена
 * не переносилась на новую строку. Реализация не зависит от ICU и локали рантайма.
 */
export function formatPrice(amount: number): string {
  return `${formatNumber(amount)}${NBSP}${TENGE_SIGN}`;
}

/** Только число с группировкой, без знака валюты: для подписей и полей ввода. */
export function formatNumber(amount: number): string {
  if (!Number.isFinite(amount)) {
    throw new RangeError(`formatPrice: ожидалось конечное число, получено ${amount}`);
  }
  const rounded = Math.round(amount);
  const sign = rounded < 0 ? "−" : "";
  const digits = String(Math.abs(rounded));
  return `${sign}${digits.replace(/\B(?=(\d{3})+(?!\d))/g, NBSP)}`;
}
