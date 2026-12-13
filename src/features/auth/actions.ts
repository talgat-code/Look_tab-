"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { siteConfig } from "@/config/site";
import { ru } from "@/content/ru";
import { safeNextPath } from "@/server/auth-routes";
import { rateLimiter } from "@/server/limits";
import { getClientIp } from "@/server/rate-limit";
import { userClient } from "@/server/supabase/clients";
import { isSupabaseConfigured } from "@/server/supabase/env";
import { requestCodeSchema, verifyCodeSchema } from "./schema";

const e = ru.auth.errors;

export interface LoginState {
  step: "email" | "code";
  email: string;
  /** Когда отправлен код (мс): для таймера «отправить снова». */
  sentAt?: number;
  errors?: { email?: string; code?: string; form?: string };
}

const MINUTE = 60_000;
/** Письма: 5 за 10 минут с адреса и 3 за 10 минут на одну почту. Попытки кода: 10 за 10 минут. */
const sendByIp = () => rateLimiter("otp-send-ip", { limit: 5, windowMs: 10 * MINUTE });
const sendByEmail = () => rateLimiter("otp-send-email", { limit: 3, windowMs: 10 * MINUTE });
const verifyByIp = () => rateLimiter("otp-verify", { limit: 10, windowMs: 10 * MINUTE });

async function clientIp() {
  return getClientIp(await headers());
}

export async function requestCode(_prev: LoginState, form: FormData): Promise<LoginState> {
  const raw = String(form.get("email") ?? "");
  if (!isSupabaseConfigured()) return { step: "email", email: raw, errors: { form: e.server } };

  const parsed = requestCodeSchema.safeParse({ email: raw });
  if (!parsed.success) {
    return { step: "email", email: raw, errors: { email: parsed.error.issues[0]?.message } };
  }
  const { email } = parsed.data;
  const next = safeNextPath(String(form.get("next") ?? ""));

  const ip = await clientIp();
  const [byIp, byEmail] = [await sendByIp().check(ip), await sendByEmail().check(email)];
  if (!byIp.allowed || !byEmail.allowed) {
    return { step: "email", email, errors: { form: e.rateLimited } };
  }

  const supabase = await userClient();
  const { error } = await supabase.auth.signInWithOtp({
    email,
    options: {
      shouldCreateUser: true,
      // Ссылка из письма ведёт сюда: /auth/callback обменяет код на сессию.
      emailRedirectTo: `${siteConfig.url}/auth/callback?next=${encodeURIComponent(next)}`,
    },
  });
  if (error) {
    // Текст ошибки Supabase не показываем: он может раскрывать, есть ли такой пользователь.
    console.error(`[auth] signInWithOtp: ${error.status ?? ""} ${error.code ?? ""}`);
    const limited = error.status === 429 || error.code === "over_email_send_rate_limit";
    return { step: "email", email, errors: { form: limited ? e.rateLimited : e.server } };
  }
  return { step: "code", email, sentAt: Date.now() };
}

export async function verifyCode(prev: LoginState, form: FormData): Promise<LoginState> {
  const next = safeNextPath(String(form.get("next") ?? ""));
  const parsed = verifyCodeSchema.safeParse({
    email: String(form.get("email") ?? prev.email),
    code: String(form.get("code") ?? ""),
  });
  if (!parsed.success) {
    const issue = parsed.error.issues[0];
    return {
      ...prev,
      step: "code",
      errors: issue?.path[0] === "email" ? { form: e.email } : { code: issue?.message },
    };
  }

  const limit = await verifyByIp().check(await clientIp());
  if (!limit.allowed) return { ...prev, step: "code", errors: { form: e.rateLimited } };

  const supabase = await userClient();
  const { error } = await supabase.auth.verifyOtp({
    email: parsed.data.email,
    token: parsed.data.code,
    type: "email",
  });
  if (error) return { ...prev, step: "code", errors: { code: e.wrongCode } };

  redirect(next);
}

export async function signOut(): Promise<void> {
  if (isSupabaseConfigured()) {
    const supabase = await userClient();
    await supabase.auth.signOut({ scope: "local" });
  }
  redirect("/");
}
