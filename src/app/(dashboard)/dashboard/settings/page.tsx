import type { Metadata } from "next";
import { ArrowLeft } from "lucide-react";
import { redirect } from "next/navigation";
import { ButtonLink } from "@/components/ui/Button";
import { routes } from "@/config/navigation";
import { ru } from "@/content/ru";
import { StoreSettingsForm } from "@/features/dashboard/StoreSettingsForm";
import { getMyStore } from "@/server/dashboard/session";

const t = ru.dashboard;

export const metadata: Metadata = { title: t.settings.title };

export default async function StoreSettingsPage() {
  const store = await getMyStore();
  if (!store) redirect(routes.dashboard);
  return (
    <>
      <ButtonLink
        href={routes.dashboard}
        variant="ghost"
        size="sm"
        className="self-start"
        iconStart={<ArrowLeft className="size-4" aria-hidden />}
      >
        {t.editor.back}
      </ButtonLink>
      <h1 className="font-display text-display-md">{t.settings.title}</h1>
      <div className="rounded-lg bg-surface p-5 shadow-card md:p-6">
        <StoreSettingsForm store={store} />
      </div>
    </>
  );
}
