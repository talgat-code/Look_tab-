import { cn } from "@/lib/cn";

export interface DayPoint {
  /** Подпись дня, уже отформатированная («12 дек.»). */
  label: string;
  views: number;
  contacts: number;
  /** Полная подпись для скринридера. */
  description: string;
}

interface StatsChartProps {
  points: readonly DayPoint[];
  title: string;
  legendViews: string;
  legendContacts: string;
  className?: string;
}

/**
 * Столбики просмотров и переходов по дням. Без библиотеки графиков: CSS-высоты от максимума.
 * Для скринридера — список значений (таблица была бы тяжелее на телефоне).
 */
export function StatsChart({
  points,
  title,
  legendViews,
  legendContacts,
  className,
}: StatsChartProps) {
  const max = Math.max(1, ...points.map((p) => p.views));
  return (
    <figure className={cn("flex flex-col gap-3", className)}>
      <figcaption className="flex flex-wrap items-center justify-between gap-2 text-sm">
        <span className="font-medium">{title}</span>
        <span className="flex items-center gap-3 text-xs text-muted" aria-hidden>
          <span className="flex items-center gap-1">
            <span className="size-2.5 rounded-full bg-brand-soft ring-1 ring-brand" />
            {legendViews}
          </span>
          <span className="flex items-center gap-1">
            <span className="size-2.5 rounded-full bg-brand" />
            {legendContacts}
          </span>
        </span>
      </figcaption>
      <ul className="flex h-32 items-end gap-1" aria-label={title}>
        {points.map((p) => (
          <li
            key={p.label}
            className="flex h-full flex-1 flex-col justify-end"
            title={p.description}
          >
            <span className="sr-only">{p.description}</span>
            <span
              aria-hidden
              className="relative w-full rounded-t-sm bg-brand-soft"
              style={{ height: `${Math.max((p.views / max) * 100, p.views > 0 ? 4 : 1)}%` }}
            >
              <span
                className="absolute inset-x-0 bottom-0 rounded-t-sm bg-brand"
                style={{
                  height: p.views > 0 ? `${Math.min((p.contacts / p.views) * 100, 100)}%` : 0,
                }}
              />
            </span>
          </li>
        ))}
      </ul>
      <div className="flex justify-between text-xs text-muted figures" aria-hidden>
        <span>{points[0]?.label}</span>
        <span>{points.at(-1)?.label}</span>
      </div>
    </figure>
  );
}
