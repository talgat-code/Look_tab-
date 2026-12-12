"use client";

import { Heart, Share2, Store as StoreIcon } from "lucide-react";
import Link from "next/link";
import { useEffect, useState, useSyncExternalStore } from "react";
import { ProductGrid, ProductGridSkeleton } from "@/components/catalog/ProductGrid";
import { Button, ButtonLink } from "@/components/ui/Button";
import { ChipLink } from "@/components/ui/Chip";
import { EmptyState } from "@/components/ui/EmptyState";
import { Select } from "@/components/ui/Select";
import { routes } from "@/config/navigation";
import { ru } from "@/content/ru";
import { shareOrCopy } from "@/features/share/share";
import { cn } from "@/lib/cn";
import type { ProductWithStore } from "@/types";
import { FavoriteButton } from "./FavoriteButton";
import {
  favoriteStores,
  groupFavorites,
  isFavoritesSort,
  shareFavoritesUrl,
  sortFavorites,
  type FavoritesSort,
} from "./groups";
import type { FavoriteEntry } from "./resolve";
import { useFavorites } from "./use-favorites";

const t = ru.favorites;
const SORT_KEY = "looktab:favorites-sort";

type Loaded = { key: string; entries: FavoriteEntry[] } | { key: string; failed: true };

/** true только после гидрации: до неё не рисуем «пусто», чтобы не мигала пустая страница. */
const useHydrated = () =>
  useSyncExternalStore(
    () => () => {},
    () => true,
    () => false,
  );

/** Товары по id с сервера: цена и наличие могли измениться с момента сохранения. */
export function useFavoriteEntries(ids: readonly string[]) {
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
      } catch {
        if (!controller.signal.aborted) setLoaded({ key, failed: true });
      }
    })();
    return () => controller.abort();
    // ids входит в key; ссылка на массив меняется только вместе с содержимым.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);

  const state =
    loaded?.key !== key ? "loading" : "failed" in loaded ? "failed" : ("ready" as const);
  return {
    state,
    entries: loaded && !("failed" in loaded) && loaded.key === key ? loaded.entries : [],
    retry: () => setAttempt((n) => n + 1),
  };
}

function readSort(): FavoritesSort {
  try {
    const value = localStorage.getItem(SORT_KEY) ?? "saved";
    return isFavoritesSort(value) ? value : "saved";
  } catch {
    return "saved";
  }
}

function FavoritesContent() {
  const hydrated = useHydrated();
  const { ids, remove } = useFavorites();
  const { state, entries: all, retry } = useFavoriteEntries(ids);
  const [sort, setSort] = useState<FavoritesSort | null>(null);
  const [shareStatus, setShareStatus] = useState<"" | "copied" | "failed">("");

  useEffect(() => {
    if (!shareStatus) return;
    const timer = window.setTimeout(() => setShareStatus(""), 2500);
    return () => window.clearTimeout(timer);
  }, [shareStatus]);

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

  if (state === "loading") {
    return (
      <div role="status" aria-label={t.loading}>
        <ProductGridSkeleton count={Math.min(ids.length, 4)} />
      </div>
    );
  }

  if (state === "failed") {
    return (
      <EmptyState
        compact
        title={t.error.title}
        description={t.error.text}
        action={<Button onClick={retry}>{ru.common.tryAgain}</Button>}
      />
    );
  }

  // Убранное только что пропадает сразу, не дожидаясь нового запроса.
  const entries = all.filter((entry) => ids.includes(entry.id));
  const groups = groupFavorites(entries);
  const currentSort = sort ?? readSort();
  const available = sortFavorites(groups.available, currentSort);
  const stores = favoriteStores(groups.available);
  const unavailableIds = [...groups.soldOut.map((p) => p.id), ...groups.gone];

  async function share() {
    const shareIds = [...groups.available, ...groups.soldOut].map((p) => p.id);
    const outcome = await shareOrCopy({
      title: t.share.title,
      url: shareFavoritesUrl(window.location.origin, shareIds),
    });
    if (outcome === "copied" || outcome === "failed") setShareStatus(outcome);
  }

  function changeSort(value: string) {
    if (!isFavoritesSort(value)) return;
    setSort(value);
    try {
      localStorage.setItem(SORT_KEY, value);
    } catch {
      // Не запомнили — не страшно.
    }
  }

  return (
    <div className="flex flex-col gap-10">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <p className="text-sm text-muted figures">{t.count(ids.length)}</p>
        <div className="relative flex flex-wrap items-end gap-3">
          {groups.available.length > 1 && (
            <Select
              label={t.sort.label}
              value={currentSort}
              onChange={(event) => changeSort(event.target.value)}
              wrapperClassName="min-w-52"
            >
              <option value="saved">{t.sort.saved}</option>
              <option value="price_asc">{t.sort.priceAsc}</option>
              <option value="price_desc">{t.sort.priceDesc}</option>
              <option value="discount">{t.sort.discount}</option>
              <option value="store">{t.sort.store}</option>
            </Select>
          )}
          {groups.available.length + groups.soldOut.length > 0 && (
            <Button
              variant="secondary"
              onClick={share}
              iconStart={<Share2 className="size-5" aria-hidden />}
            >
              {t.share.button}
            </Button>
          )}
          <p
            role="status"
            className={cn(
              "absolute top-full right-0 mt-2 rounded-full bg-ink px-4 py-2 text-sm font-medium whitespace-nowrap text-paper shadow-raised transition-opacity",
              shareStatus ? "opacity-100" : "pointer-events-none opacity-0",
            )}
          >
            {shareStatus === "copied"
              ? t.share.copied
              : shareStatus === "failed"
                ? t.share.failed
                : ""}
          </p>
        </div>
      </div>

      {stores.length > 0 && (
        <section aria-labelledby="fav-stores-title">
          <h2 id="fav-stores-title" className="mb-3 text-sm font-medium text-muted">
            {t.stores.title}
          </h2>
          <ul className="-mx-gutter scrollbar-none flex gap-2 overflow-x-auto px-gutter pb-1">
            {stores.map(({ store, count }) => (
              <li key={store.id}>
                <ChipLink href={routes.store(store.slug)}>
                  <StoreIcon className="size-4" aria-hidden />
                  {t.stores.item(store.name, count)}
                </ChipLink>
              </li>
            ))}
          </ul>
        </section>
      )}

      {available.length > 0 && (
        <section aria-labelledby="fav-available-title">
          <h2 id="fav-available-title" className="mb-4 text-lg">
            {t.groups.available(available.length)}
          </h2>
          <ProductGrid
            products={available}
            headingLevel={3}
            getHref={(product) => routes.product(product.slug)}
            renderAction={(product) => (
              <FavoriteButton productId={product.id} title={product.title} />
            )}
          />
        </section>
      )}

      {groups.soldOut.length > 0 && (
        <UnavailableList
          id="fav-sold-title"
          title={t.groups.soldOut(groups.soldOut.length)}
          items={groups.soldOut}
          onRemove={remove}
        />
      )}

      {groups.gone.length > 0 && (
        <section aria-labelledby="fav-gone-title">
          <h2 id="fav-gone-title" className="mb-2 text-lg">
            {t.groups.gone(groups.gone.length)}
          </h2>
          <ul className="border-t border-line">
            {groups.gone.map((id) => (
              <li
                key={id}
                className="flex items-center justify-between gap-3 border-b border-line py-4"
              >
                <div>
                  <p className="text-base font-medium">{t.unavailable.gone}</p>
                  <p className="text-sm text-muted">{t.unavailable.goneText}</p>
                </div>
                <Button variant="secondary" size="sm" onClick={() => remove(id)}>
                  {t.removeButton}
                </Button>
              </li>
            ))}
          </ul>
        </section>
      )}

      {unavailableIds.length > 1 && (
        <div>
          <Button variant="ghost" onClick={() => unavailableIds.forEach((id) => remove(id))}>
            {t.removeAllUnavailable}
          </Button>
        </div>
      )}
    </div>
  );
}

function UnavailableList({
  id,
  title,
  items,
  onRemove,
}: {
  id: string;
  title: string;
  items: readonly ProductWithStore[];
  onRemove: (id: string) => void;
}) {
  return (
    <section aria-labelledby={id}>
      <h2 id={id} className="mb-2 text-lg">
        {title}
      </h2>
      <ul className="border-t border-line">
        {items.map((product) => (
          <li
            key={product.id}
            className="flex flex-col gap-3 border-b border-line py-4 sm:flex-row sm:items-center sm:justify-between"
          >
            <div className="min-w-0">
              <p className="mb-1 eyebrow text-danger">{t.unavailable.soldOut}</p>
              <Link
                href={routes.product(product.slug)}
                className="text-base font-medium underline underline-offset-4 hover:text-brand"
              >
                {product.title}
              </Link>
              <p className="text-sm text-muted">
                <Link href={routes.store(product.store.slug)} className="hover:text-ink">
                  {product.store.name}
                </Link>
              </p>
            </div>
            <div className="flex shrink-0 gap-2">
              <ButtonLink href={routes.product(product.slug)} variant="secondary" size="sm">
                {t.similarLink}
              </ButtonLink>
              <Button variant="ghost" size="sm" onClick={() => onRemove(product.id)}>
                {t.removeButton}
              </Button>
            </div>
          </li>
        ))}
      </ul>
    </section>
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
