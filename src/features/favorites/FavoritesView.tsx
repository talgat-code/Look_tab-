"use client";

import { Heart } from "lucide-react";
import Link from "next/link";
import { useEffect, useState, useSyncExternalStore } from "react";
import { ProductGrid, ProductGridSkeleton } from "@/components/catalog/ProductGrid";
import { Button, ButtonLink } from "@/components/ui/Button";
import { EmptyState } from "@/components/ui/EmptyState";
import { routes } from "@/config/navigation";
import { ru } from "@/content/ru";
import { FavoriteButton } from "./FavoriteButton";
import type { FavoriteEntry } from "./resolve";
import { useFavorites } from "./use-favorites";

const t = ru.favorites;

type Loaded = { key: string; entries: FavoriteEntry[] } | { key: string; failed: true };

/** true только после гидрации: до неё не рисуем «пусто», чтобы не мигала пустая страница. */
const useHydrated = () =>
  useSyncExternalStore(
    () => () => {},
    () => true,
    () => false,
  );

/**
 * Страница избранного. Список id берётся из localStorage, сами товары приходят с сервера
 * (GET /api/products?ids=…), потому что цена и наличие могли измениться с момента сохранения.
 */
function FavoritesContent() {
  const hydrated = useHydrated();
  const { ids, remove } = useFavorites();
  const [attempt, setAttempt] = useState(0);
  const [loaded, setLoaded] = useState<Loaded | null>(null);

  const key = `${attempt}:${ids.join(",")}`;

  useEffect(() => {
    if (ids.length === 0) return;
    const controller = new AbortController();
    (async () => {
      try {
        const response = await fetch(`/api/products?ids=${encodeURIComponent(ids.join(","))}`, {
          signal: controller.signal,
        });
        if (!response.ok) throw new Error(String(response.status));
        const body = (await response.json()) as { items: FavoriteEntry[] };
        setLoaded({ key, entries: body.items });
      } catch (error) {
        if (!controller.signal.aborted) setLoaded({ key, failed: true });
        void error;
      }
    })();
    return () => controller.abort();
    // ids входит в key; ссылка на массив меняется только вместе с содержимым.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);

  if (!hydrated) return <ProductGridSkeleton count={4} />;

  if (ids.length === 0) {
    return (
      <EmptyState
        compact
        icon={<Heart />}
        title={t.empty.title}
        description={t.empty.text}
        action={<ButtonLink href={routes.catalog}>{t.empty.action}</ButtonLink>}
      />
    );
  }

  if (loaded?.key !== key) {
    return (
      <div role="status" aria-label={t.loading}>
        <ProductGridSkeleton count={Math.min(ids.length, 4)} />
      </div>
    );
  }

  if ("failed" in loaded) {
    return (
      <EmptyState
        compact
        title={t.error.title}
        description={t.error.text}
        action={<Button onClick={() => setAttempt((n) => n + 1)}>{ru.common.tryAgain}</Button>}
      />
    );
  }

  // Убранное только что пропадает сразу, не дожидаясь нового запроса.
  const entries = loaded.entries.filter((entry) => ids.includes(entry.id));
  const available = entries.flatMap((entry) =>
    entry.state === "available" ? [entry.product] : [],
  );
  const unavailable = entries.filter((entry) => entry.state !== "available");

  return (
    <div className="flex flex-col gap-12">
      {available.length > 0 && (
        <ProductGrid
          products={available}
          headingLevel={2}
          getHref={(product) => routes.product(product.slug)}
          renderAction={(product) => (
            <FavoriteButton productId={product.id} title={product.title} />
          )}
        />
      )}

      {unavailable.length > 0 && (
        <section aria-labelledby="unavailable-title">
          <h2 id="unavailable-title" className="mb-4 label-mono text-muted">
            {t.unavailableHeading}
          </h2>
          <ul className="border-t border-ink">
            {unavailable.map((entry) => (
              <li
                key={entry.id}
                className="flex flex-col gap-3 border-b border-line py-4 sm:flex-row sm:items-center sm:justify-between"
              >
                {entry.state === "sold_out" ? (
                  <div>
                    <p className="mb-1 label-mono text-accent">{t.unavailable.soldOut}</p>
                    <Link
                      href={routes.product(entry.product.slug)}
                      className="text-base font-medium underline underline-offset-4 hover:text-accent"
                    >
                      {entry.product.title}
                    </Link>
                    <p className="text-sm text-muted">{entry.product.store.name}</p>
                  </div>
                ) : (
                  <div>
                    <p className="text-base font-medium">{t.unavailable.gone}</p>
                    <p className="text-sm text-muted">{t.unavailable.goneText}</p>
                  </div>
                )}
                <Button variant="secondary" size="sm" onClick={() => remove(entry.id)}>
                  {t.removeButton}
                </Button>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}

/**
 * Высота резервируется, пока список ещё не прочитан из localStorage и не загружен с сервера:
 * иначе подвал «прыгает» при подмене скелетона итоговым содержимым.
 */
export function FavoritesView() {
  return (
    <div className="min-h-96">
      <FavoritesContent />
    </div>
  );
}
