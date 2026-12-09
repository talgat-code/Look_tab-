import { X } from "lucide-react";
import Link from "next/link";
import { ru } from "@/content/ru";

const t = ru.catalogPage.active;

export interface ActiveFilterChip {
  key: string;
  label: string;
  removeHref: string;
}

interface ActiveFiltersProps {
  filters: readonly ActiveFilterChip[];
  resetHref: string;
}

/**
 * Выбранные условия чипами над сеткой. Каждый чип и «Сбросить всё» — обычные ссылки:
 * снятие фильтра работает без JavaScript и попадает в историю браузера.
 */
export function ActiveFilters({ filters, resetHref }: ActiveFiltersProps) {
  if (filters.length === 0) return null;

  return (
    <div aria-label={t.label} role="group" className="flex flex-wrap items-center gap-2">
      {filters.map((filter) => (
        <Link
          key={filter.key}
          href={filter.removeHref}
          aria-label={t.remove(filter.label)}
          className="inline-flex h-11 items-center gap-2 rounded-full border border-brand bg-brand-soft px-4 text-sm font-medium text-brand transition-colors hover:bg-brand hover:text-on-brand"
        >
          {filter.label}
          <X className="size-4" aria-hidden />
        </Link>
      ))}
      <Link
        href={resetHref}
        className="inline-flex h-11 items-center px-2 text-sm font-medium underline underline-offset-4 transition-colors hover:text-brand"
      >
        {t.resetAll}
      </Link>
    </div>
  );
}
