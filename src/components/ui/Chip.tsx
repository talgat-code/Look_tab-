import type { ComponentProps } from "react";
import { cn } from "@/lib/cn";

export interface ChipProps extends ComponentProps<"button"> {
  selected?: boolean;
  /** Моноширинные цифры: для размеров и числовых значений. */
  mono?: boolean;
}

/**
 * Переключатель-фильтр (стиль, размер, «со скидкой»). Это кнопка с aria-pressed,
 * поэтому работает с клавиатуры и озвучивается как «нажата / не нажата».
 */
export function Chip({
  selected = false,
  mono = false,
  className,
  type = "button",
  children,
  ...props
}: ChipProps) {
  return (
    <button
      type={type}
      aria-pressed={selected}
      className={cn(
        "inline-flex h-11 min-w-11 shrink-0 items-center justify-center gap-2 rounded-sm border px-3 text-sm whitespace-nowrap transition-colors select-none",
        mono && "figures",
        selected
          ? "border-ink bg-ink text-paper"
          : "border-line-strong bg-transparent text-ink hover:border-ink",
        "disabled:border-line disabled:bg-transparent disabled:text-muted disabled:line-through disabled:hover:border-line",
        className,
      )}
      {...props}
    >
      {children}
    </button>
  );
}
