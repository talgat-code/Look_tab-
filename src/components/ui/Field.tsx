import type { ReactNode } from "react";
import { cn } from "@/lib/cn";

interface FieldProps {
  id: string;
  label: string;
  hint?: string;
  error?: string;
  /** Скрыть подпись визуально, оставив её для скринридера. */
  hideLabel?: boolean;
  className?: string;
  children: ReactNode;
}

export const fieldControl =
  "h-12 w-full rounded-md border border-line-strong bg-surface px-4 text-base text-ink placeholder:text-muted transition-colors hover:border-ink disabled:cursor-not-allowed disabled:border-line disabled:bg-paper-deep disabled:text-muted aria-[invalid=true]:border-danger";

export const hintId = (id: string) => `${id}-hint`;
export const errorId = (id: string) => `${id}-error`;

/** Подпись, подсказка и ошибка вокруг любого поля. Связь с полем — через id и aria-describedby. */
export function Field({ id, label, hint, error, hideLabel, className, children }: FieldProps) {
  return (
    <div className={cn("flex flex-col gap-1.5", className)}>
      <label htmlFor={id} className={cn("text-sm font-medium", hideLabel && "sr-only")}>
        {label}
      </label>
      {children}
      {hint && !error && (
        <p id={hintId(id)} className="text-xs text-muted">
          {hint}
        </p>
      )}
      {error && (
        <p id={errorId(id)} className="text-xs font-medium text-danger">
          {error}
        </p>
      )}
    </div>
  );
}

export function describedBy(id: string, hint?: string, error?: string): string | undefined {
  if (error) return errorId(id);
  if (hint) return hintId(id);
  return undefined;
}
