import { Shirt } from "lucide-react";
import Image from "next/image";
import { ru } from "@/content/ru";
import { cn } from "@/lib/cn";
import type { ProductImage as ProductImageData } from "@/types";

interface ProductImageProps {
  image?: ProductImageData;
  /** Подпись плейсхолдера, если у изображения её нет. */
  fallbackAlt: string;
  sizes?: string;
  priority?: boolean;
  /** Миниатюра: у плейсхолдера только значок, без подписи. */
  compact?: boolean;
  className?: string;
}

/**
 * Фото 4:5. Пока снимков нет, показывается нейтральный блок с подписью:
 * внешних картинок в проекте нет. Когда появятся src, ничего менять не придётся.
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
        "relative flex aspect-[4/5] items-end justify-between gap-2 border border-line bg-paper-deep p-3 text-muted",
        className,
      )}
    >
      {compact ? (
        <Shirt className="m-auto size-5" strokeWidth={1.25} aria-hidden />
      ) : (
        <>
          {/* Подпись и значок внизу: сверху лежат бейджи и сердечко карточки. */}
          <span className="label-mono">{image?.caption ?? ru.product.photoPending}</span>
          <Shirt className="size-6 shrink-0" strokeWidth={1.25} aria-hidden />
        </>
      )}
    </div>
  );
}
