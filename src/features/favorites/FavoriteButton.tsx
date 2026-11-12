"use client";

import { Heart } from "lucide-react";
import { ru } from "@/content/ru";
import { cn } from "@/lib/cn";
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
      onClick={() => toggle(productId)}
      className={cn(
        "relative z-10 inline-flex h-11 min-w-11 items-center justify-center gap-2 rounded-sm border bg-paper px-3 text-sm font-medium transition-colors",
        active ? "border-accent text-accent" : "border-line-strong text-ink hover:border-ink",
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
