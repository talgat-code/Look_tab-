import { ArrowRight } from "lucide-react";
import Link from "next/link";
import { cn } from "@/lib/cn";

interface SectionHeadingProps {
  id: string;
  title: string;
  /** Ссылка «Все →» справа. */
  link?: { href: string; label: string; ariaLabel?: string };
  className?: string;
}

/** Заголовок блока на странице: «Находки недели … Все →». */
export function SectionHeading({ id, title, link, className }: SectionHeadingProps) {
  return (
    <div className={cn("mb-4 flex items-end justify-between gap-4", className)}>
      <h2 id={id} className="font-display text-display-md">
        {title}
      </h2>
      {link && (
        <Link
          href={link.href}
          aria-label={link.ariaLabel}
          className="-mr-2 inline-flex h-11 shrink-0 items-center gap-1 rounded-full px-2 text-sm font-semibold text-brand transition-colors hover:text-brand-deep"
        >
          {link.label}
          <ArrowRight className="size-4" aria-hidden />
        </Link>
      )}
    </div>
  );
}
