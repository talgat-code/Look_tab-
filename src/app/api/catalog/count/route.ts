import type { NextRequest } from "next/server";
import { countCatalog } from "@/features/catalog/get-catalog";

/**
 * Сколько вещей подходит под фильтры. Нужен кнопке «Показать N вещей» в мобильных фильтрах.
 * Параметры те же, что у страницы каталога (lib/url-state).
 * Ответ: { total: number, facets: CatalogFacets } — счётчики фильтров для черновика шторки.
 */
export async function GET(request: NextRequest) {
  const params = Object.fromEntries(request.nextUrl.searchParams);
  const body = await countCatalog(params);
  return Response.json(body, { headers: { "Cache-Control": "no-store" } });
}
