import type { Metadata } from "next";
import { Container } from "@/components/layout/Container";
import { Notice } from "@/components/ui/Notice";
import { ru } from "@/content/ru";
import { FavoritesNote } from "@/features/favorites/FavoritesNote";
import { FavoritesView } from "@/features/favorites/FavoritesView";
import { parseIdsParam } from "@/features/favorites/resolve";
import { SharedFavorites } from "@/features/favorites/SharedFavorites";
import { isSupabaseConfigured } from "@/server/supabase/env";

const t = ru.favorites;

/** Личная страница без своего содержимого на сервере: закрыта от индексации. */
export const metadata: Metadata = {
  title: t.meta.title,
  description: t.meta.description,
  robots: { index: false, follow: false },
};

interface Props {
  searchParams: Promise<{ shared?: string | string[] }>;
}

export default async function FavoritesPage({ searchParams }: Props) {
  const raw = (await searchParams).shared;
  if (raw !== undefined) {
    const ids = parseIdsParam(typeof raw === "string" ? raw : null);
    return (
      <Container className="pt-section-sm pb-section">
        <header className="mb-8 max-w-3xl">
          <h1 className="font-display text-display-lg text-balance">{t.shared.title}</h1>
          <p className="mt-4 text-base text-muted">{t.shared.lead}</p>
        </header>
        {ids && ids.length > 0 ? (
          <SharedFavorites ids={ids} />
        ) : (
          <Notice tone="warning">{t.shared.invalid}</Notice>
        )}
      </Container>
    );
  }

  return (
    <Container className="pt-section-sm pb-section">
      <header className="mb-8 max-w-3xl">
        <h1 className="font-display text-display-lg text-balance">{t.title}</h1>
        <FavoritesNote loginEnabled={isSupabaseConfigured()} />
      </header>
      <FavoritesView />
    </Container>
  );
}
