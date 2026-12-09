/** Оттенок свотча для цвета, которого нет в справочнике: нейтральный, название видно рядом. */
export const UNKNOWN_COLOR_HEX = "#c8c4bb";

/** Светлые свотчи получают обводку, иначе белый круг теряется на белой карточке. */
export function isLightColor(hex: string): boolean {
  const n = parseInt(hex.slice(1), 16);
  const [r, g, b] = [(n >> 16) & 255, (n >> 8) & 255, n & 255];
  return 0.299 * r + 0.587 * g + 0.114 * b > 200;
}
