import type { ComponentProps } from "react";
import { cn } from "@/lib/cn";

/** Заглушка на время загрузки. Скрыта от скринридера: статус загрузки объявляет контейнер. */
export function Skeleton({ className, ...props }: ComponentProps<"div">) {
  return (
    <div
      aria-hidden
      className={cn("animate-skeleton rounded-md bg-paper-deep", className)}
      {...props}
    />
  );
}
