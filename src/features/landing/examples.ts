import { routes } from "@/config/navigation";
import { toSearchParams } from "@/lib/url-state";
import type { ProductQuery } from "@/types";

/**
 * Примеры запросов под поиском на главной. Подписи в content/landing.ts, а условия здесь:
 * ссылка ведёт в каталог с уже заполненными фильтрами. Условия заданы явно, а не строкой
 * поиска, чтобы пример не ломался, если разбор текста изменится.
 */
export const heroExampleQueries = {
  hoodie: { text: "худи", styles: ["relaxed-fit"] },
  trousers: { text: "чёрные брюки", sizes: ["M"], priceMax: 20_000 },
  classic: { styles: ["classic", "for-study"] },
} as const satisfies Record<string, ProductQuery>;

export type HeroExampleKey = keyof typeof heroExampleQueries;

export function heroExampleHref(key: HeroExampleKey): string {
  const query = heroExampleQueries[key] as ProductQuery;
  return `${routes.catalog}?${toSearchParams(query).toString()}`;
}
