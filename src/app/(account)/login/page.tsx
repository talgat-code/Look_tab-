import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Container } from "@/components/layout/Container";
import { ButtonLink } from "@/components/ui/Button";
import { Notice } from "@/components/ui/Notice";
import { routes } from "@/config/navigation";
import { ru } from "@/content/ru";
import { LoginForm } from "@/features/auth/LoginForm";
import { getSession } from "@/server/account/session";
import { isProtectedPath, safeNextPath } from "@/server/auth-routes";
import { isSupabaseConfigured } from "@/server/supabase/env";

const t = ru.auth;

export const metadata: Metadata = {
  title: t.meta.title,
  description: t.meta.description,
  robots: { index: false, follow: false },
};

interface Props {
  searchParams: Promise<{ next?: string | string[] }>;
}

export default async function LoginPage({ searchParams }: Props) {
  const raw = (await searchParams).next;
  const next = safeNextPath(typeof raw === "string" ? raw : null);
  if (await getSession()) redirect(next);
  const configured = isSupabaseConfigured();

  return (
    <Container className="flex max-w-md flex-col gap-6 pt-8 pb-section md:pt-section-sm">
      <header>
        <h1 className="font-display text-display-lg text-balance">{t.title}</h1>
        {configured && (
          <p className="mt-3 text-base text-muted">
            {isProtectedPath(next.split("?")[0]!) ? t.leadStore : t.lead}
          </p>
        )}
      </header>
      <div className="rounded-lg bg-surface p-5 shadow-card md:p-6">
        {configured ? (
          <LoginForm next={next} />
        ) : (
          <div className="flex flex-col items-start gap-4">
            <Notice tone="info" title={t.unavailableTitle}>
              {t.unavailableText}
            </Notice>
            <ButtonLink href={routes.favorites} variant="secondary">
              {ru.profilePage.account.favorites}
            </ButtonLink>
          </div>
        )}
      </div>
    </Container>
  );
}
