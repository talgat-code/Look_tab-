import type { ComponentProps } from "react";
import { cn } from "@/lib/cn";

export type BadgeTone = "accent" | "ink" | "outline" | "success";

const tones: Record<BadgeTone, string> = {
  accent: "bg-accent text-paper border-accent",
  ink: "bg-ink text-paper border-ink",
  outline: "bg-paper text-ink border-ink",
  success: "bg-success text-paper border-success",
};

export interface BadgeProps extends ComponentProps<"span"> {
  tone?: BadgeTone;
}

/** Короткая метка на товаре: скидка, «последний размер», «новинка». Не интерактивная. */
export function Badge({ tone = "ink", className, ...props }: BadgeProps) {
  return (
    <span
      className={cn(
        "inline-flex min-h-6 items-center rounded-sm border px-2 py-0.5 label-mono leading-4 font-medium",
        tones[tone],
        className,
      )}
      {...props}
    />
  );
}
