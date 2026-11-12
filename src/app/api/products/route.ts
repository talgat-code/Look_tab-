import type { NextRequest } from "next/server";
import { parseIdsParam, resolveFavorites } from "@/features/favorites/resolve";

/**
 * Товары по сохранённым id (страница «Избранное»): GET /api/products?ids=p-001,p-002.
 * Для каждого id возвращается состояние: available | sold_out | gone (см. features/favorites/resolve.ts).
 * Ответ: { items: FavoriteEntry[] }. 400 при странных id или более 100 штук.
 */
export async function GET(request: NextRequest) {
  const ids = parseIdsParam(request.nextUrl.searchParams.get("ids"));
  if (ids === null) {
    return Response.json({ items: [], error: "invalid_ids" }, { status: 400 });
  }
  const items = await resolveFavorites(ids);
  return Response.json({ items }, { headers: { "Cache-Control": "no-store" } });
}
