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

/** Пустая выдача, ошибка, нет данных. Тонкая линия сверху и снизу вместо карточки. */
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
        "flex flex-col items-start gap-4 border-y border-line py-10 md:py-14",
        className,
      )}
    >
      {icon && <span className="text-muted [&_svg]:size-7">{icon}</span>}
      <h2
        className={cn(
          "max-w-[22ch] font-display text-balance",
          compact ? "text-2xl" : "text-display-md",
        )}
      >
        {title}
      </h2>
      {description && <p className="max-w-prose text-base text-muted">{description}</p>}
      {action && <div className="pt-2">{action}</div>}
    </div>
  );
}
