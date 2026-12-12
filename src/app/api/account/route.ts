import type { NextRequest } from "next/server";
import { accountPatchSchema } from "@/features/account/schema";
import { getSession } from "@/server/account/session";
import { isSameOrigin } from "@/server/http";

const MAX_BODY_BYTES = 10_000;
const noStore = { "Cache-Control": "private, no-store" };

/**
 * Аккаунт для браузера: кто вошёл, «мой размер» и избранное с сервера.
 * GET → {user: null} для гостя. PATCH {favorites?: {add, remove}, mySizes?} → то же после записи.
 * Права проверяет RLS: функции работают от имени пользователя из cookie.
 */
export async function GET() {
  const session = await getSession();
  if (!session) return Response.json({ user: null }, { headers: noStore });
  try {
    const [profile, favorites] = await Promise.all([
      session.api.profile(),
      session.api.favorites(),
    ]);
    if (!profile) return Response.json({ user: null }, { headers: noStore });
    return Response.json(
      {
        user: { id: profile.id, displayName: profile.displayName, avatarUrl: profile.avatarUrl },
        mySizes: profile.mySizes,
        favorites,
      },
      { headers: noStore },
    );
  } catch {
    return Response.json({ error: "server" }, { status: 503, headers: noStore });
  }
}

export async function PATCH(request: NextRequest) {
  if (!isSameOrigin(request.headers)) return new Response(null, { status: 403 });
  const session = await getSession();
  if (!session) return new Response(null, { status: 401 });

  const text = await request.text().catch(() => "");
  if (text.length > MAX_BODY_BYTES) return new Response(null, { status: 413 });
  let raw: unknown;
  try {
    raw = JSON.parse(text);
  } catch {
    return new Response(null, { status: 400 });
  }
  const parsed = accountPatchSchema.safeParse(raw);
  if (!parsed.success) return new Response(null, { status: 400 });

  try {
    const { favorites, mySizes } = parsed.data;
    const [ids, profile] = await Promise.all([
      favorites
        ? session.api.syncFavorites(favorites.add, favorites.remove)
        : session.api.favorites(),
      mySizes ? session.api.updateProfile({ mySizes }) : session.api.profile(),
    ]);
    return Response.json({ favorites: ids, mySizes: profile?.mySizes ?? [] }, { headers: noStore });
  } catch {
    return Response.json({ error: "server" }, { status: 503, headers: noStore });
  }
}
