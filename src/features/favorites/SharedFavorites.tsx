"use client";

import { Heart } from "lucide-react";
import { useState } from "react";
import { ProductGrid, ProductGridSkeleton } from "@/components/catalog/ProductGrid";
import { Button, ButtonLink } from "@/components/ui/Button";
import { EmptyState } from "@/components/ui/EmptyState";
import { Notice } from "@/components/ui/Notice";
import { routes } from "@/config/navigation";
import { ru } from "@/content/ru";
import { FavoriteButton } from "./FavoriteButton";
import { useFavoriteEntries } from "./FavoritesView";
import { groupFavorites } from "./groups";
import { favoritesStore } from "./use-favorites";

const t = ru.favorites;

/** Подборка по ссылке «поделиться»: только просмотр и «сохранить себе». */
export function SharedFavorites({ ids }: { ids: readonly string[] }) {
  const { state, entries, retry } = useFavoriteEntries(ids);
  const [saved, setSaved] = useState(false);

  if (state === "loading") return <ProductGridSkeleton count={Math.min(ids.length, 4)} />;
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

  const { available, soldOut } = groupFavorites(entries);
  const products = [...available, ...soldOut];
  if (products.length === 0) {
    return (
      <EmptyState
        compact
        icon={<Heart />}
        title={t.unavailable.gone}
        description={t.unavailable.goneText}
        action={<ButtonLink href={routes.catalog}>{t.empty.action}</ButtonLink>}
      />
    );
  }

  function saveAll() {
    const mine = favoritesStore.getSnapshot();
    const extra = products.map((p) => p.id).filter((id) => !mine.includes(id));
    favoritesStore.replace([...extra, ...mine].slice(0, 100));
    setSaved(true);
  }

  return (
    <div className="flex flex-col gap-8">
      <div className="flex flex-wrap items-center gap-3" aria-live="polite">
        {saved ? (
          <>
            <Notice tone="success" role="status">
              {t.shared.saved}
            </Notice>
            <ButtonLink href={routes.favorites} variant="secondary">
              {t.shared.mine}
            </ButtonLink>
          </>
        ) : (
          <Button onClick={saveAll} iconStart={<Heart className="size-5" aria-hidden />}>
            {t.shared.saveAll}
          </Button>
        )}
      </div>
      <ProductGrid
        products={available}
        headingLevel={2}
        getHref={(product) => routes.product(product.slug)}
        renderAction={(product) => <FavoriteButton productId={product.id} title={product.title} />}
      />
      {soldOut.length > 0 && (
        <section aria-labelledby="shared-sold-title">
          <h2 id="shared-sold-title" className="mb-4 text-lg">
            {t.groups.soldOut(soldOut.length)}
          </h2>
          <ProductGrid
            products={soldOut}
            headingLevel={3}
            getHref={(product) => routes.product(product.slug)}
          />
        </section>
      )}
    </div>
  );
}
