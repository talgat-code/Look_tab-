import { cn } from "@/lib/cn";

/** Точка свежести: зелёная — магазин недавно подтвердил наличие, красная — данные устарели. */
export function FreshnessDot({
  stale = false,
  className,
}: {
  stale?: boolean;
  className?: string;
}) {
  return (
    <span
      aria-hidden
      className={cn(
        "inline-block size-1.5 shrink-0 rounded-full",
        stale ? "bg-danger" : "bg-ok",
        className,
      )}
    />
  );
}
