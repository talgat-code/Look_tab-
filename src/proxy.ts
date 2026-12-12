import { NextResponse, type NextRequest } from "next/server";
import { isProtectedPath, loginUrl } from "@/server/auth-routes";
import { buildCsp, createNonce } from "@/server/security/csp";
import { getSupabasePublicEnv } from "@/server/supabase/env";
import { refreshSession } from "@/server/supabase/proxy-session";

/**
 * Перед каждой страницей:
 * 1. ставит Content-Security-Policy с nonce этого запроса (Next добавит его своим скриптам);
 * 2. продлевает сессию Supabase (cookies);
 * 3. без входа не пускает в /dashboard и /admin — отправляет на /login?next=…
 *
 * Это только первый рубеж: права (роль, членство в магазине) проверяет каждая страница
 * и каждое Server Action, а в базе — RLS.
 */
export async function proxy(request: NextRequest) {
  const nonce = createNonce();
  const csp = buildCsp({
    nonce,
    dev: process.env.NODE_ENV === "development",
    supabaseOrigin: getSupabasePublicEnv()?.url ?? null,
    https: request.nextUrl.protocol === "https:",
  });
  const requestHeaders = new Headers(request.headers);
  requestHeaders.set("x-nonce", nonce);
  requestHeaders.set("Content-Security-Policy", csp);

  const { response, userId } = await refreshSession(request, requestHeaders);
  response.headers.set("Content-Security-Policy", csp);

  const { pathname, search } = request.nextUrl;
  if (!userId && isProtectedPath(pathname)) {
    const redirect = NextResponse.redirect(new URL(loginUrl(pathname + search), request.url));
    for (const cookie of response.cookies.getAll()) redirect.cookies.set(cookie);
    redirect.headers.set("Content-Security-Policy", csp);
    return redirect;
  }
  return response;
}

export const config = {
  matcher: [
    {
      source:
        "/((?!api|_next/static|_next/image|favicon.ico|icon.png|apple-icon.png|manifest.webmanifest|robots.txt|sitemap.xml|brand/|images/).*)",
      missing: [
        { type: "header", key: "next-router-prefetch" },
        { type: "header", key: "purpose", value: "prefetch" },
      ],
    },
  ],
};
