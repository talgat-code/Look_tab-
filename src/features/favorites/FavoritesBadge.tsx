"use client";

import { ru } from "@/content/ru";
import { useFavorites } from "./use-favorites";

/**
 * Подпись пункта «Избранное» в нижнем меню с числом над иконкой. Скринридер слышит
 * одну фразу «Избранное, товаров: N»: видимые подпись и число от него скрыты.
 */
export function FavoritesBadge() {
  const { count } = useFavorites();
  if (count === 0) return <>{ru.nav.favorites}</>;

  return (
    <>
      <span className="sr-only">{ru.header.favorites(count)}</span>
      <span aria-hidden>{ru.nav.favorites}</span>
      <span
        aria-hidden
        className="absolute top-1.5 left-1/2 ml-1.5 inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-brand px-1.5 text-xs font-semibold text-on-brand figures"
      >
        {count}
      </span>
    </>
  );
}
