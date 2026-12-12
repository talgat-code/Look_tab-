import { NextResponse, type NextRequest } from "next/server";
import { isProtectedPath, loginUrl } from "@/server/auth-routes";
import { refreshSession } from "@/server/supabase/proxy-session";

/**
 * Перед каждой страницей:
 * 1. продлевает сессию Supabase (cookies);
 * 2. без входа не пускает в /dashboard и /admin — отправляет на /login?next=…
 *
 * Это только первый рубеж: права (роль, членство в магазине) проверяет каждая страница
 * и каждое Server Action, а в базе — RLS.
 */
export async function proxy(request: NextRequest) {
  const requestHeaders = new Headers(request.headers);
  const { response, userId } = await refreshSession(request, requestHeaders);

  const { pathname, search } = request.nextUrl;
  if (!userId && isProtectedPath(pathname)) {
    const redirect = NextResponse.redirect(new URL(loginUrl(pathname + search), request.url));
    for (const cookie of response.cookies.getAll()) redirect.cookies.set(cookie);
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
