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
import { PriceTag } from "./PriceTag";
import { DiscountBadge, LastSizeBadge, NewBadge } from "./ProductBadges";
import { ProductImage } from "./ProductImage";

interface ProductCardProps {
  product: ProductWithStore;
  /** Адрес карточки товара. Без него карточка не кликабельна (витрина, превью). */
  href?: string;
  /** Кнопка поверх фото справа вверху (например, «в избранное»). Должна быть выше ссылки (z-10). */
  action?: ReactNode;
  /** «Сейчас» для бейджа «Новинка» и даты обновления; нужен тестам и витрине. */
  now?: Date;
  /** Первые карточки над сгибом грузим сразу. */
  priority?: boolean;
  /** Уровень заголовка названия: h2, если над сеткой только h1 (каталог, избранное), иначе h3. */
  headingLevel?: 2 | 3;
  className?: string;
}

/**
 * Карточка товара: фото, магазин, название, цена, размеры в наличии и свежесть данных.
 * Ссылка растянута на всю карточку (::after), поэтому в доступном дереве это одна ссылка с названием.
 * Устаревшие данные (старше 14 дней) подсвечены акцентом.
 */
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
  const lastSize = hasLastSize(product);
  const isNew = isNewProduct(product, now);
  const stale = isStale(product, now);
  const sizes = getInStockSizes(product);
  /** Не больше двух бейджей: важнее всего скидка, затем «последний размер», затем «новинка». */
  const badges = [
    discount > 0 && <DiscountBadge key="discount" percent={discount} />,
    lastSize && <LastSizeBadge key="last" />,
    isNew && <NewBadge key="new" />,
  ]
    .filter(Boolean)
    .slice(0, 2);

  return (
    <article className={cn("group relative flex flex-col", className)}>
      <div className="relative">
        <ProductImage
          image={product.images[0]}
          fallbackAlt={product.title}
          priority={priority}
          className="transition-colors group-hover:border-ink"
        />
        {badges.length > 0 && (
          <div className="absolute top-2 left-2 flex max-w-3/5 flex-col items-start gap-1">
            {badges}
          </div>
        )}
        {action && <div className="absolute top-2 right-2">{action}</div>}
      </div>

      <div className="mt-3 flex flex-col gap-1.5">
        <p className="label-mono text-muted">{product.store.name}</p>
        <Heading className="text-base leading-snug font-medium text-balance">
          {href ? (
            <Link href={href} className="after:absolute after:inset-0 hover:underline">
              {product.title}
            </Link>
          ) : (
            product.title
          )}
        </Heading>
        <PriceTag price={product.price} oldPrice={product.oldPrice} />
        {sizes.length > 0 && (
          <p className="figures text-xs text-muted">
            <span className="sr-only">{ru.product.availableSizes}: </span>
            {sizes.join(" ")}
          </p>
        )}
        <p className={cn("text-xs", stale ? "font-medium text-accent" : "text-muted")}>
          {ru.product.updated(formatRelativeDate(product.updatedAt, now))}
        </p>
        {isDemoData && <p className="label-mono text-muted">{ru.demo.label}</p>}
      </div>
    </article>
  );
}
