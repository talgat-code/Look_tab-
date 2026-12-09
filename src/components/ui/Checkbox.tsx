import { Check } from "lucide-react";
import { useId, type ComponentProps, type ReactNode } from "react";
import { cn } from "@/lib/cn";
import { errorId } from "./Field";

export interface CheckboxProps extends Omit<ComponentProps<"input">, "type" | "children"> {
  /** Подпись; может содержать ссылку. */
  label: ReactNode;
  error?: string;
}

/** Нативный чекбокс: клавиатура и озвучка из коробки, квадрат 20px внутри зоны нажатия 44px. */
export function Checkbox({ label, error, className, id, ...props }: CheckboxProps) {
  const generatedId = useId();
  const inputId = id ?? generatedId;

  return (
    <div className={cn("flex flex-col gap-1.5", className)}>
      <div className="flex items-start gap-3">
        <span className="relative mt-1.5 flex size-5 shrink-0 items-center justify-center">
          <input
            id={inputId}
            type="checkbox"
            className="peer absolute -inset-3 size-11 cursor-pointer appearance-none rounded-sm opacity-0"
            aria-invalid={error ? true : undefined}
            aria-describedby={error ? errorId(inputId) : undefined}
            {...props}
          />
          <span
            aria-hidden
            className={cn(
              "pointer-events-none flex size-5 items-center justify-center rounded-sm border bg-surface text-on-brand transition-colors",
              error ? "border-danger" : "border-line-strong",
              "peer-checked:border-brand peer-checked:bg-brand peer-checked:*:opacity-100",
              "peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-ink",
              "peer-disabled:border-line peer-disabled:bg-paper-deep",
            )}
          >
            <Check className="size-3.5 opacity-0" strokeWidth={3} />
          </span>
        </span>
        <label htmlFor={inputId} className="min-h-11 cursor-pointer py-2 text-sm leading-snug">
          {label}
        </label>
      </div>
      {error && (
        <p id={errorId(inputId)} className="text-xs font-medium text-danger">
          {error}
        </p>
      )}
    </div>
  );
}
