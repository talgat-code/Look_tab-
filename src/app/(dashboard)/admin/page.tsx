import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Container } from "@/components/layout/Container";
import { EmptyState } from "@/components/ui/EmptyState";
import { ButtonLink } from "@/components/ui/Button";
import { routes } from "@/config/navigation";
import { ru } from "@/content/ru";
import { AdminPanel } from "@/features/admin/AdminPanel";
import { getCurrentProfile } from "@/server/account/session";
import { getDashboard } from "@/server/dashboard/session";

const t = ru.admin;

export const metadata: Metadata = { title: t.meta.title, robots: { index: false, follow: false } };

interface Props {
  searchParams: Promise<{ q?: string | string[]; tab?: string | string[] }>;
}

export default async function AdminPage({ searchParams }: Props) {
  const ctx = await getDashboard();
  if (!ctx) redirect(routes.login(routes.admin));
  const profile = await getCurrentProfile();
  if (profile?.role !== "admin") {
    return (
      <Container className="max-w-2xl pt-8 pb-section">
        <EmptyState
          title={t.forbidden.title}
          description={t.forbidden.text}
          action={<ButtonLink href={routes.home}>{ru.common.backToHome}</ButtonLink>}
        />
      </Container>
    );
  }

  const params = await searchParams;
  const q = typeof params.q === "string" ? params.q.slice(0, 100) : "";
  const tab = params.tab === "leads" || params.tab === "products" ? params.tab : "stores";
  const [overview, products] = await Promise.all([
    ctx.api.adminOverview(),
    ctx.api.adminProducts(q, 50),
  ]);

  return (
    <Container className="flex max-w-4xl flex-col gap-6 pt-6 pb-section">
      <h1 className="font-display text-display-lg">{t.title}</h1>
      <AdminPanel
        stores={overview.stores}
        leads={overview.leads}
        products={products}
        query={q}
        tab={tab}
      />
    </Container>
  );
}
