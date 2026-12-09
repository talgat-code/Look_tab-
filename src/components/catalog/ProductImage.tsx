import Image from "next/image";
import { ru } from "@/content/ru";
import { cn } from "@/lib/cn";
import type { ProductImage as ProductImageData } from "@/types";
import { HangerIcon } from "../ui/HangerIcon";

interface ProductImageProps {
  image?: ProductImageData;
  fallbackAlt: string;
  sizes?: string;
  priority?: boolean;
  /** Мелкое превью (избранное, миниатюры): без подписи. */
  compact?: boolean;
  className?: string;
}

/**
 * Фото товара 4:5. Пока магазин не загрузил фото — фирменный плейсхолдер:
 * тёплый фон и вешалка из логотипа, без выдуманных картинок.
 */
export function ProductImage({
  image,
  fallbackAlt,
  sizes,
  priority,
  compact = false,
  className,
}: ProductImageProps) {
  if (image?.src) {
    return (
      <div className={cn("relative aspect-[4/5] overflow-hidden bg-paper-deep", className)}>
        <Image
          src={image.src}
          alt={image.alt}
          fill
          sizes={sizes ?? "(min-width: 64rem) 25vw, (min-width: 48rem) 33vw, 50vw"}
          priority={priority}
          className="object-cover"
        />
      </div>
    );
  }

  return (
    <div
      role="img"
      aria-label={image?.alt ?? fallbackAlt}
      className={cn(
        "relative flex aspect-[4/5] flex-col items-center justify-center gap-2 overflow-hidden bg-paper-deep text-line-strong",
        className,
      )}
    >
      <HangerIcon className={compact ? "size-6" : "size-12"} aria-hidden />
      {!compact && (
        <span className="text-xs font-medium text-muted">
          {image?.caption ?? ru.product.photoPending}
        </span>
      )}
    </div>
  );
}
