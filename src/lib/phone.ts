/**
 * Казахстанские номера (+7). Маска при вводе и нормализация перед отправкой.
 */

/** Национальная часть номера без кода страны (в нормальном номере 10 цифр; лишние не отрезаем). */
function nationalDigits(raw: string): string {
  const digits = raw.replace(/\D/g, "");
  if (digits === "") return "";
  const hasPlus = raw.trim().startsWith("+");
  const startsWithCountry = digits.startsWith("7") || digits.startsWith("8");
  // Маска всегда начинается с «+7», поэтому при повторном вводе первая цифра — код страны.
  // Номер, вставленный без «+» ровно в 10 цифр и начинающийся на 7 (7011234567), национальный.
  if (startsWithCountry && (hasPlus || digits.length !== 10 || digits.startsWith("8"))) {
    return digits.slice(1);
  }
  return digits;
}

/** «87011234567» → «+7 (701) 123-45-67»; частичный ввод маскируется по мере набора. */
export function maskKzPhone(raw: string): string {
  const digits = nationalDigits(raw).slice(0, 10);
  if (digits === "") return raw.trim().startsWith("+") || /\d/.test(raw) ? "+7" : "";
  const a = digits.slice(0, 3);
  const b = digits.slice(3, 6);
  const c = digits.slice(6, 8);
  const d = digits.slice(8, 10);
  let out = `+7 (${a}`;
  if (digits.length >= 3) out += ")";
  if (b) out += ` ${b}`;
  if (c) out += `-${c}`;
  if (d) out += `-${d}`;
  return out;
}

/** Телефон в виде «+77011234567» или null, если номер неполный или не казахстанский. */
export function normalizeKzPhone(raw: string): string | null {
  const digits = nationalDigits(raw);
  if (digits.length !== 10 || !digits.startsWith("7")) return null;
  return `+7${digits}`;
}
