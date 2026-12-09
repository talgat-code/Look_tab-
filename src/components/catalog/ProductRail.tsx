import type { ReactNode } from "react";
import { cn } from "@/lib/cn";
import type { ProductWithStore } from "@/types";
import { ProductCard } from "./ProductCard";

interface ProductRailProps {
  products: readonly ProductWithStore[];
  getHref: (product: ProductWithStore) => string;
  renderAction?: (product: ProductWithStore) => ReactNode;
  now?: Date;
  labelledBy: string;
  className?: string;
}

/**
 * Горизонтальная лента карточек со snap-прокруткой на телефоне и планшете;
 * на десктопе — обычная сетка в пять колонок, без прокрутки.
 */
export function ProductRail({
  products,
  getHref,
  renderAction,
  now,
  labelledBy,
  className,
}: ProductRailProps) {
  return (
    <ul
      aria-labelledby={labelledBy}
      className={cn(
        "-mx-gutter scrollbar-none flex snap-x snap-mandatory scroll-px-gutter gap-3 overflow-x-auto px-gutter pb-2",
        "lg:mx-0 lg:grid lg:grid-cols-5 lg:gap-5 lg:overflow-visible lg:px-0",
        className,
      )}
    >
      {products.map((product, index) => (
        <li key={product.id} className="w-5/12 shrink-0 snap-start md:w-3/10 lg:w-auto">
          <ProductCard
            product={product}
            href={getHref(product)}
            action={renderAction?.(product)}
            now={now}
            priority={index < 2}
          />
        </li>
      ))}
    </ul>
  );
}
