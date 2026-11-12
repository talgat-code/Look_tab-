import { useId, type ComponentProps } from "react";
import { cn } from "@/lib/cn";
import { Field, describedBy, fieldControl } from "./Field";

export interface TextareaProps extends ComponentProps<"textarea"> {
  label: string;
  hint?: string;
  error?: string;
  hideLabel?: boolean;
  wrapperClassName?: string;
}

export function Textarea({
  label,
  hint,
  error,
  hideLabel,
  wrapperClassName,
  className,
  id,
  rows = 4,
  ...props
}: TextareaProps) {
  const generatedId = useId();
  const textareaId = id ?? generatedId;

  return (
    <Field
      id={textareaId}
      label={label}
      hint={hint}
      error={error}
      hideLabel={hideLabel}
      className={wrapperClassName}
    >
      <textarea
        id={textareaId}
        rows={rows}
        className={cn(fieldControl, "h-auto resize-y py-3", className)}
        aria-invalid={error ? true : undefined}
        aria-describedby={describedBy(textareaId, hint, error)}
        {...props}
      />
    </Field>
  );
}
