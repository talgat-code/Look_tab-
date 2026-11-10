import { useId, type ComponentProps } from "react";
import { cn } from "@/lib/cn";
import { Field, describedBy, fieldControl } from "./Field";

export interface InputProps extends ComponentProps<"input"> {
  label: string;
  hint?: string;
  error?: string;
  hideLabel?: boolean;
  /** Класс для обёртки (подпись + поле); className относится к самому <input>. */
  wrapperClassName?: string;
}

export function Input({
  label,
  hint,
  error,
  hideLabel,
  wrapperClassName,
  className,
  id,
  ...props
}: InputProps) {
  const generatedId = useId();
  const inputId = id ?? generatedId;

  return (
    <Field
      id={inputId}
      label={label}
      hint={hint}
      error={error}
      hideLabel={hideLabel}
      className={wrapperClassName}
    >
      <input
        id={inputId}
        className={cn(fieldControl, className)}
        aria-invalid={error ? true : undefined}
        aria-describedby={describedBy(inputId, hint, error)}
        {...props}
      />
    </Field>
  );
}
