import type { ReactNode } from "react";
import { cn } from "@/lib/cn";

interface EmptyStateProps {
  title: string;
  description?: string;
  /** Обычно кнопка «Сбросить фильтры» или ссылка. */
  action?: ReactNode;
  icon?: ReactNode;
  /** Заголовок поменьше: когда на странице есть собственный крупный h1. */
  compact?: boolean;
  className?: string;
}

/** Пустая выдача, ошибка, нет данных: белая карточка с иконкой, текстом и действием. */
export function EmptyState({
  title,
  description,
  action,
  icon,
  compact = false,
  className,
}: EmptyStateProps) {
  return (
    <div
      className={cn(
        "flex flex-col items-center gap-3 rounded-lg bg-surface px-6 py-10 text-center shadow-card md:py-14",
        className,
      )}
    >
      {icon && (
        <span className="mb-1 inline-flex size-14 items-center justify-center rounded-full bg-brand-soft text-brand [&_svg]:size-7">
          {icon}
        </span>
      )}
      <h2
        className={cn(
          "max-w-[24ch] font-display text-balance",
          compact ? "text-xl" : "text-display-md",
        )}
      >
        {title}
      </h2>
      {description && <p className="max-w-prose text-base text-muted">{description}</p>}
      {action && <div className="pt-2">{action}</div>}
    </div>
  );
}
