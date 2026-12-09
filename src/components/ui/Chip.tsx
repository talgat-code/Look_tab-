import Link from "next/link";
import type { ComponentProps } from "react";
import { cn } from "@/lib/cn";

export function chipStyles({
  selected = false,
  mono = false,
  className,
}: { selected?: boolean; mono?: boolean; className?: string } = {}): string {
  return cn(
    "inline-flex h-11 min-w-11 shrink-0 items-center justify-center gap-2 rounded-full border px-4 text-sm font-medium whitespace-nowrap transition-colors select-none",
    mono && "figures",
    selected
      ? "border-brand bg-brand text-on-brand"
      : "border-line bg-surface text-ink hover:border-ink",
    className,
  );
}

export interface ChipProps extends ComponentProps<"button"> {
  selected?: boolean;
  /** Цифры одинаковой ширины: для размеров и числовых значений. */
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
      className={chipStyles({
        selected,
        mono,
        className: cn(
          "disabled:cursor-not-allowed disabled:border-line disabled:bg-paper-deep disabled:text-muted disabled:hover:border-line",
          // Зачёркнут только недоступный размер; пустая категория или стиль просто бледные.
          mono && "disabled:line-through",
          className,
        ),
      })}
      {...props}
    >
      {children}
    </button>
  );
}

export interface ChipLinkProps extends ComponentProps<typeof Link> {
  /** Текущий раздел: отмечается aria-current. */
  selected?: boolean;
}

/** Чип-ссылка: быстрый переход в каталог с готовым фильтром. */
export function ChipLink({ selected = false, className, ...props }: ChipLinkProps) {
  return (
    <Link
      aria-current={selected ? "page" : undefined}
      className={chipStyles({ selected, className })}
      {...props}
    />
  );
}
