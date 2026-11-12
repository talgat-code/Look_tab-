import type { ReactNode } from "react";
import { cn } from "@/lib/cn";
import type { ProductWithStore } from "@/types";
import { Skeleton } from "../ui/Skeleton";
import { ProductCard } from "./ProductCard";

interface ProductGridProps {
  products: readonly ProductWithStore[];
  /** Как получить адрес карточки; не задан — карточки без ссылок. */
  getHref?: (product: ProductWithStore) => string;
  /** Кнопка поверх фото каждой карточки (например, «в избранное»). */
  renderAction?: (product: ProductWithStore) => ReactNode;
  now?: Date;
  /** См. ProductCard: h2, если над сеткой нет заголовка второго уровня. */
  headingLevel?: 2 | 3;
  className?: string;
}

const gridClasses =
  "grid grid-cols-2 gap-x-3 gap-y-8 md:grid-cols-3 md:gap-x-6 md:gap-y-12 lg:grid-cols-4";

/** Сетка каталога: 2 колонки на телефоне, 3 на планшете, 4 на десктопе. */
export function ProductGrid({
  products,
  getHref,
  renderAction,
  now,
  headingLevel,
  className,
}: ProductGridProps) {
  return (
    <ul className={cn(gridClasses, className)}>
      {products.map((product, index) => (
        <li key={product.id}>
          <ProductCard
            product={product}
            href={getHref?.(product)}
            action={renderAction?.(product)}
            now={now}
            headingLevel={headingLevel}
            priority={index < 4}
          />
        </li>
      ))}
    </ul>
  );
}

export function ProductCardSkeleton() {
  return (
    <div className="flex flex-col gap-3">
      <Skeleton className="aspect-[4/5]" />
      <Skeleton className="h-3 w-1/3" />
      <Skeleton className="h-5 w-4/5" />
      <Skeleton className="h-4 w-1/2" />
    </div>
  );
}

/** Каркас сетки на время загрузки. */
export function ProductGridSkeleton({
  count = 8,
  className,
}: {
  count?: number;
  className?: string;
}) {
  return (
    <ul className={cn(gridClasses, className)} aria-hidden>
      {Array.from({ length: count }, (_, index) => (
        <li key={index}>
          <ProductCardSkeleton />
        </li>
      ))}
    </ul>
  );
}
