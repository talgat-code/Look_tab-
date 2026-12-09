import Link from "next/link";
import type { ReactNode } from "react";
import { isDemoData } from "@/config/site";
import { ru } from "@/content/ru";
import { cn } from "@/lib/cn";
import { formatRelativeDate } from "@/lib/format-date";
import {
  getDiscountPercent,
  getInStockSizes,
  hasLastSize,
  isNewProduct,
  isStale,
} from "@/lib/product";
import type { ProductWithStore } from "@/types";
import { FreshnessDot } from "./FreshnessDot";
import { PriceTag } from "./PriceTag";
import { DiscountBadge, LastSizeBadge, NewBadge } from "./ProductBadges";
import { ProductImage } from "./ProductImage";

interface ProductCardProps {
  product: ProductWithStore;
  href?: string;
  action?: ReactNode;
  now?: Date;
  priority?: boolean;
  headingLevel?: 2 | 3;
  className?: string;
}

export function ProductCard({
  product,
  href,
  action,
  now,
  priority,
  headingLevel = 3,
  className,
}: ProductCardProps) {
  const Heading = headingLevel === 2 ? "h2" : "h3";
  const discount = getDiscountPercent(product);
  const stale = isStale(product, now);
  const sizes = getInStockSizes(product);
  const badges = [
    discount > 0 && <DiscountBadge key="discount" percent={discount} />,
    hasLastSize(product) && <LastSizeBadge key="last" />,
    isNewProduct(product, now) && <NewBadge key="new" />,
  ]
    .filter(Boolean)
    .slice(0, 2);

  return (
    <article className={cn("group relative flex flex-col", className)}>
      <div className="relative overflow-hidden rounded-lg">
        <ProductImage
          image={product.images[0]}
          fallbackAlt={product.title}
          priority={priority}
          className="transition-transform duration-200 group-hover:scale-[1.02]"
        />
        {badges.length > 0 && (
          <div className="absolute top-2.5 left-2.5 flex max-w-3/5 flex-col items-start gap-1">
            {badges}
          </div>
        )}
        {action && <div className="absolute top-2 right-2 z-10">{action}</div>}
      </div>

      <div className="mt-2.5 flex flex-col gap-1">
        <PriceTag price={product.price} oldPrice={product.oldPrice} />
        <Heading className="line-clamp-2 text-sm leading-snug font-medium">
          {href ? (
            <Link href={href} className="after:absolute after:inset-0 hover:underline">
              {product.title}
            </Link>
          ) : (
            product.title
          )}
        </Heading>
        <p
          className={cn(
            "flex flex-wrap items-center gap-x-1.5 text-xs",
            stale ? "text-danger" : "text-muted",
          )}
        >
          <span>{product.store.name}</span>
          <FreshnessDot stale={stale} />
          <span className="shrink-0">
            <span className="sr-only">{ru.product.updated("")}</span>
            {formatRelativeDate(product.updatedAt, now)}
          </span>
        </p>
        {sizes.length > 0 && (
          <p className="text-xs text-muted figures">
            <span className="sr-only">{ru.product.availableSizes}: </span>
            {sizes.join(" · ")}
          </p>
        )}
        {isDemoData && <p className="text-xs text-muted">{ru.demo.label}</p>}
      </div>
    </article>
  );
}
