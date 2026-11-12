"use client";

import { Heart } from "lucide-react";
import Link from "next/link";
import { routes } from "@/config/navigation";
import { ru } from "@/content/ru";
import { cn } from "@/lib/cn";
import { useFavorites } from "./use-favorites";

/** Ссылка «Избранное» со счётчиком для шапки. На телефоне только сердечко и число. */
export function FavoritesLink({ className }: { className?: string }) {
  const { count } = useFavorites();

  return (
    <Link
      href={routes.favorites}
      aria-label={ru.header.favorites(count)}
      className={cn(
        "inline-flex h-11 min-w-11 items-center justify-center gap-2 rounded-sm px-2 text-sm font-medium transition-colors hover:text-accent",
        className,
      )}
    >
      <Heart className="size-5" aria-hidden />
      <span className="hidden md:inline" aria-hidden>
        {ru.nav.favorites}
      </span>
      {count > 0 && (
        <span
          aria-hidden
          className="inline-flex h-5 min-w-5 items-center justify-center rounded-sm bg-ink px-1 figures text-xs text-paper"
        >
          {count}
        </span>
      )}
    </Link>
  );
}
