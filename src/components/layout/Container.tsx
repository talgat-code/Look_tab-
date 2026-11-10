import type { ComponentProps } from "react";
import { cn } from "@/lib/cn";

/** Центрированная колонка страницы: max 84rem, боковые поля растут вместе с экраном. */
export function Container({ className, ...props }: ComponentProps<"div">) {
  return <div className={cn("mx-auto w-full max-w-page px-gutter", className)} {...props} />;
}
