"use client";

import { Heart } from "lucide-react";
import { ru } from "@/content/ru";
import { cn } from "@/lib/cn";
import { track } from "@/features/tracking/client";
import { useFavorites } from "./use-favorites";

interface FavoriteButtonProps {
  productId: string;
  /** Название вещи: попадает в подпись для скринридера. */
  title: string;
  /** Показать подпись рядом с сердечком (страница товара). */
  withLabel?: boolean;
  className?: string;
}

/**
 * Сердечко «в избранное». aria-pressed сообщает состояние, подпись называет вещь.
 * На карточке ставится поверх фото (z-10 выше растянутой ссылки карточки).
 */
export function FavoriteButton({
  productId,
  title,
  withLabel = false,
  className,
}: FavoriteButtonProps) {
  const { isFavorite, toggle } = useFavorites();
  const active = isFavorite(productId);

  return (
    <button
      type="button"
      aria-pressed={active}
      aria-label={active ? ru.favorites.remove(title) : ru.favorites.add(title)}
      onClick={() => {
        if (!active) track("favorite_add", { productId });
        toggle(productId);
      }}
      className={cn(
        "relative z-10 inline-flex h-11 min-w-11 items-center justify-center gap-2 rounded-full bg-surface text-sm font-semibold shadow-card transition-colors",
        withLabel ? "border border-line px-4" : "px-0",
        active ? "text-brand" : "text-ink hover:text-brand",
        className,
      )}
    >
      <Heart className={cn("size-5", active && "fill-current")} aria-hidden />
      {withLabel && (
        <span aria-hidden>{active ? ru.favorites.inFavorites : ru.favorites.addShort}</span>
      )}
    </button>
  );
}
