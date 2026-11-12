import type { Metadata } from "next";
import { Container } from "@/components/layout/Container";
import { ru } from "@/content/ru";
import { FavoritesView } from "@/features/favorites/FavoritesView";

const t = ru.favorites;

/** Личная страница без своего содержимого на сервере: закрыта от индексации. */
export const metadata: Metadata = {
  title: t.meta.title,
  description: t.meta.description,
  robots: { index: false, follow: false },
};

export default function FavoritesPage() {
  return (
    <Container className="pt-section-sm pb-section">
      <header className="mb-10 max-w-3xl">
        <h1 className="font-display text-display-lg text-balance">{t.title}</h1>
        <p className="mt-4 text-sm text-muted">{t.note}</p>
      </header>
      <FavoritesView />
    </Container>
  );
}
