import { ChevronDown } from "lucide-react";
import { useId, type ComponentProps } from "react";
import { cn } from "@/lib/cn";
import { Field, describedBy, fieldControl } from "./Field";

export interface SelectProps extends ComponentProps<"select"> {
  label: string;
  hint?: string;
  error?: string;
  hideLabel?: boolean;
  wrapperClassName?: string;
}

/**
 * Нативный <select>: на телефонах открывается системный список, он быстрее и доступнее
 * любого самодельного. Стилизуется только «закрытое» состояние.
 */
export function Select({
  label,
  hint,
  error,
  hideLabel,
  wrapperClassName,
  className,
  id,
  children,
  ...props
}: SelectProps) {
  const generatedId = useId();
  const selectId = id ?? generatedId;

  return (
    <Field
      id={selectId}
      label={label}
      hint={hint}
      error={error}
      hideLabel={hideLabel}
      className={wrapperClassName}
    >
      <div className="relative">
        <select
          id={selectId}
          className={cn(fieldControl, "cursor-pointer appearance-none pr-10", className)}
          aria-invalid={error ? true : undefined}
          aria-describedby={describedBy(selectId, hint, error)}
          {...props}
        >
          {children}
        </select>
        <ChevronDown
          className="pointer-events-none absolute top-1/2 right-3 size-4 -translate-y-1/2 text-ink"
          aria-hidden
        />
      </div>
    </Field>
  );
}
