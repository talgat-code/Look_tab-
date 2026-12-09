import { SIZE_SYSTEMS, sortSizes } from "@/lib/sizes";
import { parseStringList } from "@/lib/stored-list";

export const MY_SIZE_KEY = "looktab:my-size";

const KNOWN = new Set(Object.values(SIZE_SYSTEMS).flat());

/** Сохранённые размеры покупателя: только известные значения сеток, по порядку. */
export function parseMySizes(raw: string | null): string[] {
  return sortSizes(parseStringList(raw, 20).filter((size) => KNOWN.has(size)));
}
