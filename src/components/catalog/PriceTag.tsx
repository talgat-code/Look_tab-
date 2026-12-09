import { ru } from "@/content/ru";
import { cn } from "@/lib/cn";
import { formatPrice } from "@/lib/format-price";
import { getDiscountPercent } from "@/lib/product";

type PriceSize = "sm" | "md" | "lg";

const sizes: Record<PriceSize, { price: string; old: string }> = {
  sm: { price: "text-base", old: "text-xs" },
  md: { price: "text-lg", old: "text-sm" },
  lg: { price: "text-2xl", old: "text-base" },
};

interface PriceTagProps {
  price: number;
  oldPrice?: number;
  size?: PriceSize;
  className?: string;
}

/**
 * Цена в тенге: «20 000 ₸». Со скидкой прежняя цена рядом зачёркнута.
 * Скринридер получает подписи «Цена» и «Старая цена», а не только числа.
 */
export function PriceTag({ price, oldPrice, size = "md", className }: PriceTagProps) {
  const discounted = getDiscountPercent({ price, oldPrice }) > 0;

  return (
    <p className={cn("flex flex-wrap items-baseline gap-x-2 figures", className)}>
      <span className="sr-only">{ru.product.price}: </span>
      <span className={cn("font-bold", sizes[size].price)}>{formatPrice(price)}</span>
      {discounted && oldPrice !== undefined && (
        <>
          <span className="sr-only">{ru.product.oldPrice}: </span>
          <s className={cn("text-muted", sizes[size].old)}>{formatPrice(oldPrice)}</s>
        </>
      )}
    </p>
  );
}
