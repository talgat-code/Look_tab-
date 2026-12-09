import { ChevronLeft, ChevronRight } from "lucide-react";
import Link from "next/link";
import { cn } from "@/lib/cn";

interface PaginationLabels {
  nav: string;
  previous: string;
  next: string;
  page: (n: number) => string;
  current: (n: number) => string;
}

interface PaginationProps {
  page: number;
  pageCount: number;
  /** Адрес страницы n. Ссылки, а не кнопки: работают без JS и индексируются. */
  getHref: (page: number) => string;
  labels: PaginationLabels;
  className?: string;
}

/** Номера страниц с многоточием: 1 … 4 [5] 6 … 12. */
export function pageWindow(page: number, pageCount: number): (number | "gap")[] {
  const wanted = new Set([1, pageCount, page - 1, page, page + 1]);
  const pages = [...wanted].filter((n) => n >= 1 && n <= pageCount).sort((a, b) => a - b);
  const result: (number | "gap")[] = [];
  pages.forEach((n, index) => {
    const previous = pages[index - 1];
    if (previous !== undefined && n - previous > 1) result.push("gap");
    result.push(n);
  });
  return result;
}

const cell =
  "inline-flex h-11 min-w-11 items-center justify-center rounded-full border px-3 text-sm font-medium transition-colors";

export function Pagination({ page, pageCount, getHref, labels, className }: PaginationProps) {
  if (pageCount <= 1) return null;

  return (
    <nav aria-label={labels.nav} className={className}>
      <ul className="flex flex-wrap items-center gap-2">
        <li>
          {page > 1 ? (
            <Link
              href={getHref(page - 1)}
              rel="prev"
              className={cn(cell, "gap-1 border-line-strong hover:border-ink")}
            >
              <ChevronLeft className="size-4" aria-hidden />
              <span className="max-sm:sr-only">{labels.previous}</span>
            </Link>
          ) : null}
        </li>
        {pageWindow(page, pageCount).map((item, index) =>
          item === "gap" ? (
            <li key={`gap-${index}`} aria-hidden className="px-1 text-muted">
              …
            </li>
          ) : (
            <li key={item}>
              <Link
                href={getHref(item)}
                aria-label={item === page ? labels.current(item) : labels.page(item)}
                aria-current={item === page ? "page" : undefined}
                className={cn(
                  cell,
                  "figures",
                  item === page
                    ? "border-brand bg-brand text-on-brand"
                    : "border-line-strong hover:border-ink",
                )}
              >
                {item}
              </Link>
            </li>
          ),
        )}
        <li>
          {page < pageCount ? (
            <Link
              href={getHref(page + 1)}
              rel="next"
              className={cn(cell, "gap-1 border-line-strong hover:border-ink")}
            >
              <span className="max-sm:sr-only">{labels.next}</span>
              <ChevronRight className="size-4" aria-hidden />
            </Link>
          ) : null}
        </li>
      </ul>
    </nav>
  );
}
