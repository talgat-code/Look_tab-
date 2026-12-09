import type { Metadata } from "next";
import { Heart } from "lucide-react";
import { Container } from "@/components/layout/Container";
import { ButtonLink } from "@/components/ui/Button";
import { routes } from "@/config/navigation";
import { ru } from "@/content/ru";

const t = ru.profilePage;

export const metadata: Metadata = {
  title: t.meta.title,
  description: t.meta.description,
  robots: { index: false, follow: true },
};

export default function ProfilePage() {
  return (
    <Container className="flex max-w-2xl flex-col gap-4 pt-6 pb-section md:pt-section-sm">
      <h1 className="font-display text-display-lg">{t.title}</h1>

      <section aria-labelledby="buyer-title" className="rounded-lg bg-surface p-5 shadow-card">
        <h2 id="buyer-title" className="text-lg">
          {t.buyer.title}
        </h2>
        <p className="mt-2 text-base text-muted">{t.buyer.text}</p>
        <ButtonLink
          href={routes.favorites}
          variant="secondary"
          className="mt-4"
          iconStart={<Heart className="size-5" aria-hidden />}
        >
          {t.buyer.favorites}
        </ButtonLink>
      </section>

      <section aria-labelledby="store-title" className="rounded-lg bg-night p-5 text-on-brand">
        <p className="eyebrow text-night-muted">{t.store.eyebrow}</p>
        <h2 id="store-title" className="mt-2 text-xl text-balance">
          {t.store.title}
        </h2>
        <p className="mt-2 text-base text-night-muted">{t.store.text}</p>
        <div className="mt-4 flex flex-wrap items-center gap-3">
          <ButtonLink href={routes.forStores}>{t.store.apply}</ButtonLink>
          <p className="text-sm text-night-muted">
            {t.store.login} — {t.store.soon}
          </p>
        </div>
      </section>
    </Container>
  );
}
