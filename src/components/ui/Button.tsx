import Link from "next/link";
import { LoaderCircle } from "lucide-react";
import type { ComponentProps, ReactNode } from "react";
import { ru } from "@/content/ru";
import { cn } from "@/lib/cn";

export type ButtonVariant = "primary" | "secondary" | "ghost";
export type ButtonSize = "sm" | "md" | "lg";

const base =
  "inline-flex shrink-0 select-none items-center justify-center gap-2 whitespace-nowrap rounded-full border font-sans font-semibold transition-colors";

/** Минимальная высота зоны нажатия — 44px (h-11), поэтому «малая» кнопка отличается шрифтом и отступами. */
const sizes: Record<ButtonSize, string> = {
  sm: "h-11 px-4 text-sm",
  md: "h-12 px-5 text-base",
  lg: "h-14 px-7 text-lg",
};

const variants: Record<ButtonVariant, string> = {
  primary: "border-brand bg-brand text-on-brand hover:border-brand-deep hover:bg-brand-deep",
  secondary: "border-line bg-surface text-ink hover:border-ink",
  ghost: "border-transparent bg-transparent text-ink hover:bg-paper-deep",
};

const disabledStyles =
  "disabled:pointer-events-none disabled:border-line disabled:bg-paper-deep disabled:text-muted aria-disabled:pointer-events-none aria-disabled:border-line aria-disabled:bg-paper-deep aria-disabled:text-muted";

export function buttonStyles({
  variant = "primary",
  size = "md",
  className,
}: {
  variant?: ButtonVariant;
  size?: ButtonSize;
  className?: string;
} = {}): string {
  return cn(base, sizes[size], variants[variant], disabledStyles, className);
}

interface CommonProps {
  variant?: ButtonVariant;
  size?: ButtonSize;
  iconStart?: ReactNode;
  iconEnd?: ReactNode;
}

export interface ButtonProps extends ComponentProps<"button">, CommonProps {
  /** Показывает спиннер и блокирует повторное нажатие. */
  loading?: boolean;
}

export function Button({
  variant,
  size,
  loading = false,
  disabled,
  iconStart,
  iconEnd,
  className,
  children,
  type = "button",
  ...props
}: ButtonProps) {
  return (
    <button
      type={type}
      className={buttonStyles({ variant, size, className })}
      disabled={disabled || loading}
      aria-busy={loading || undefined}
      {...props}
    >
      {loading ? (
        <>
          <LoaderCircle className="size-4 animate-spin" aria-hidden />
          <span className="sr-only">{ru.common.loading}</span>
        </>
      ) : (
        iconStart
      )}
      {children}
      {!loading && iconEnd}
    </button>
  );
}

export interface ButtonLinkProps extends ComponentProps<typeof Link>, CommonProps {}

export function ButtonLink({
  variant,
  size,
  iconStart,
  iconEnd,
  className,
  children,
  ...props
}: ButtonLinkProps) {
  return (
    <Link className={buttonStyles({ variant, size, className })} {...props}>
      {iconStart}
      {children}
      {iconEnd}
    </Link>
  );
}
