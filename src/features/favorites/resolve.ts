import { isPurchasable } from "@/lib/product";
import { productRepository } from "@/server/repositories";
import type { ProductWithStore } from "@/types";

/**
 * Что показать для сохранённого id:
 * - available: товар в каталоге;
 * - sold_out: распродан, страница показывает «Нет в наличии» и похожие вещи;
 * - gone: товар скрыт магазином или id неизвестен. Подробности скрытого не раскрываем.
 */
export type FavoriteEntry =
  | { id: string; state: "available" | "sold_out"; product: ProductWithStore }
  | { id: string; state: "gone" };

export const MAX_FAVORITE_IDS = 100;
const ID_PATTERN = /^[A-Za-z0-9_-]{1,64}$/;

/** Разбирает ?ids=a,b,c. null — параметр некорректен (слишком много, странные символы). */
export function parseIdsParam(raw: string | null): string[] | null {
  if (raw === null || raw.trim() === "") return [];
  const ids = [
    ...new Set(
      raw
        .split(",")
        .map((id) => id.trim())
        .filter(Boolean),
    ),
  ];
  if (ids.length > MAX_FAVORITE_IDS || ids.some((id) => !ID_PATTERN.test(id))) return null;
  return ids;
}

/** Состояние каждого сохранённого id в порядке списка. Ничего не пропускается молча. */
export async function resolveFavorites(ids: readonly string[]): Promise<FavoriteEntry[]> {
  const found = await productRepository.listByIds(ids, { includeUnavailable: true });
  const byId = new Map(found.map((product) => [product.id, product]));

  return ids.map((id): FavoriteEntry => {
    const product = byId.get(id);
    if (!product || product.status === "hidden") return { id, state: "gone" };
    return { id, state: isPurchasable(product) ? "available" : "sold_out", product };
  });
}
