import type { ComponentProps } from "react";
import { cn } from "@/lib/cn";

export type BadgeTone = "sale" | "ink" | "outline" | "brand";

const tones: Record<BadgeTone, string> = {
  sale: "bg-sale-soft text-sale border-sale-soft",
  ink: "bg-ink text-paper border-ink",
  outline: "bg-surface text-ink border-line",
  brand: "bg-brand text-on-brand border-brand",
};

export interface BadgeProps extends ComponentProps<"span"> {
  tone?: BadgeTone;
}

/** Короткая метка на товаре: скидка, «последний размер», «новинка». Не интерактивная. */
export function Badge({ tone = "ink", className, ...props }: BadgeProps) {
  return (
    <span
      className={cn(
        "inline-flex min-h-7 items-center rounded-sm border px-2 py-0.5 text-sm leading-5 font-semibold figures",
        tones[tone],
        className,
      )}
      {...props}
    />
  );
}
