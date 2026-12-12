import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Container } from "@/components/layout/Container";
import { ButtonLink } from "@/components/ui/Button";
import { Notice } from "@/components/ui/Notice";
import { routes } from "@/config/navigation";
import { ru } from "@/content/ru";
import { getSession } from "@/server/account/session";
import { isSupabaseConfigured } from "@/server/supabase/env";

const t = ru.dashboard;

export const metadata: Metadata = {
  title: { default: t.meta.title, template: `%s — ${t.meta.title}` },
  robots: { index: false, follow: false },
};

/** Кабинет: только для вошедших. proxy.ts уже не пустил гостя, здесь — вторая проверка. */
export default async function DashboardLayout({ children }: { children: React.ReactNode }) {
  if (!isSupabaseConfigured()) {
    return (
      <Container className="flex max-w-2xl flex-col gap-4 pt-8 pb-section">
        <h1 className="font-display text-display-lg">{t.title}</h1>
        <Notice title={t.unavailable.title}>{t.unavailable.text}</Notice>
        <ButtonLink href={routes.forStores} className="self-start">
          {t.unavailable.apply}
        </ButtonLink>
      </Container>
    );
  }
  if (!(await getSession())) redirect(routes.login(routes.dashboard));
  return (
    <Container className="flex max-w-4xl flex-col gap-6 pt-6 pb-section">{children}</Container>
  );
}
