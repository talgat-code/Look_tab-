import { Search, SlidersHorizontal } from "lucide-react";
import Link from "next/link";
import { routes } from "@/config/navigation";
import { ru } from "@/content/ru";
import { cn } from "@/lib/cn";

interface SearchBarProps {
  defaultValue?: string;
  className?: string;
}

/**
 * Поиск одной строкой. Обычная форма GET в каталог: работает без JavaScript.
 * Каталог сам разбирает «худи, размер L, до 18 000 ₸» на фильтры.
 */
export function SearchBar({ defaultValue, className }: SearchBarProps) {
  return (
    <form
      role="search"
      aria-label={ru.search.label}
      action={routes.catalog}
      method="get"
      className={cn(
        "flex h-13 items-center gap-1 rounded-full border border-line bg-surface pr-1 pl-4 shadow-card has-[input:focus-visible]:outline-2 has-[input:focus-visible]:outline-offset-2 has-[input:focus-visible]:outline-ink",
        className,
      )}
    >
      <Search className="size-5 shrink-0 text-muted" aria-hidden />
      <label htmlFor="site-search" className="sr-only">
        {ru.search.label}
      </label>
      <input
        id="site-search"
        name="q"
        type="search"
        defaultValue={defaultValue}
        placeholder={ru.search.placeholder}
        enterKeyHint="search"
        autoComplete="off"
        className="h-full min-w-0 flex-1 bg-transparent px-2 text-base text-ink placeholder:text-muted focus:outline-none"
      />
      <button type="submit" className="sr-only">
        {ru.search.submit}
      </button>
      <Link
        href={routes.catalog}
        aria-label={ru.search.filters}
        className="inline-flex size-11 shrink-0 items-center justify-center rounded-full text-ink transition-colors hover:bg-paper-deep"
      >
        <SlidersHorizontal className="size-5" aria-hidden />
      </Link>
    </form>
  );
}
