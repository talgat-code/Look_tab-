import { CircleAlert, CircleCheck, Info, TriangleAlert } from "lucide-react";
import type { ComponentProps, ReactNode } from "react";
import { cn } from "@/lib/cn";

export type NoticeTone = "info" | "warning" | "success" | "error";

const tones: Record<NoticeTone, { box: string; icon: ReactNode }> = {
  info: { box: "border-line-strong", icon: <Info className="size-5" aria-hidden /> },
  warning: {
    box: "border-accent",
    icon: <TriangleAlert className="size-5 text-accent" aria-hidden />,
  },
  success: {
    box: "border-success",
    icon: <CircleCheck className="size-5 text-success" aria-hidden />,
  },
  error: { box: "border-accent", icon: <CircleAlert className="size-5 text-accent" aria-hidden /> },
};

export interface NoticeProps extends Omit<ComponentProps<"div">, "title"> {
  tone?: NoticeTone;
  title?: ReactNode;
}

/**
 * Заметное сообщение на странице: предупреждение об устаревших данных, итог отправки формы.
 * Рамка 1px и значок: цвет не единственный носитель смысла. Для динамических сообщений
 * передавайте role="status" (спокойное) или role="alert" (ошибка).
 */
export function Notice({ tone = "info", title, className, children, ...props }: NoticeProps) {
  return (
    <div
      className={cn("flex gap-3 rounded-sm border bg-paper p-4", tones[tone].box, className)}
      {...props}
    >
      <span className="mt-0.5 shrink-0">{tones[tone].icon}</span>
      <div className="min-w-0 text-sm">
        {title && <p className="font-medium">{title}</p>}
        {children && <div className={cn(title && "mt-1 text-muted")}>{children}</div>}
      </div>
    </div>
  );
}
