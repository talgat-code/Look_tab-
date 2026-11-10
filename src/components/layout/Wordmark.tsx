import Link from "next/link";
import { ru } from "@/content/ru";
import { routes } from "@/config/navigation";
import { cn } from "@/lib/cn";

/** Логотип-вордмарк. Единственное место, где акцентная точка стоит «просто так». */
export function Wordmark({ className }: { className?: string }) {
  return (
    <Link
      href={routes.home}
      aria-label={ru.common.home}
      className={cn(
        "inline-flex h-11 items-center font-display text-xl leading-none tracking-[-0.05em]",
        className,
      )}
    >
      {ru.site.name}
      <span className="text-accent" aria-hidden>
        .
      </span>
    </Link>
  );
}
