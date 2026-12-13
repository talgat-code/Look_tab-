import { type NextRequest, NextResponse } from "next/server";
import { siteConfig } from "@/config/site";
import { safeNextPath } from "@/server/auth-routes";
import { userClient } from "@/server/supabase/clients";
import { isSupabaseConfigured } from "@/server/supabase/env";

/**
 * Возврат после клика по ссылке входа из письма. Supabase присылает сюда `?code`,
 * мы меняем его на сессию (куки пишет userClient) и отправляем пользователя дальше.
 * При ошибке или без кода — обратно на страницу входа.
 */
export async function GET(request: NextRequest): Promise<NextResponse> {
  const { searchParams } = new URL(request.url);
  const code = searchParams.get("code");
  const next = safeNextPath(searchParams.get("next"));

  if (code && isSupabaseConfigured()) {
    const supabase = await userClient();
    const { error } = await supabase.auth.exchangeCodeForSession(code);
    if (!error) return NextResponse.redirect(new URL(next, siteConfig.url));
  }

  return NextResponse.redirect(new URL("/login", siteConfig.url));
}
