"use client";

import { useState } from "react";
import { ru } from "@/content/ru";
import { cn } from "@/lib/cn";
import type { ProductImage as ProductImageData } from "@/types";
import { ProductImage } from "./ProductImage";

const t = ru.productPage.gallery;

interface ProductGalleryProps {
  images: readonly ProductImageData[];
  title: string;
  className?: string;
}

/**
 * Галерея. На телефоне это горизонтальная лента с прилипанием к кадру (scroll-snap, листается
 * пальцем), на десктопе: крупный кадр и колонка миниатюр слева. Миниатюры — кнопки с aria-pressed.
 */
export function ProductGallery({ images, title, className }: ProductGalleryProps) {
  const [active, setActive] = useState(0);
  const total = images.length;
  const current = images[active] ?? images[0];

  return (
    <div className={className} role="group" aria-label={t.label}>
      {/* Телефон и планшет: лента. */}
      <ul
        className="-mx-gutter flex snap-x snap-mandatory gap-2 overflow-x-auto px-gutter pb-2 lg:hidden"
        tabIndex={0}
        aria-label={t.label}
      >
        {images.map((image, index) => (
          <li
            key={`${image.src ?? image.caption ?? "ph"}-${index}`}
            className="w-[82%] shrink-0 snap-center sm:w-[60%]"
          >
            <ProductImage
              image={image}
              fallbackAlt={t.photo(index + 1, total)}
              priority={index === 0}
              sizes="(min-width: 40rem) 60vw, 82vw"
            />
          </li>
        ))}
      </ul>

      {/* Десктоп: миниатюры и крупный кадр. */}
      <div className="hidden gap-4 lg:grid lg:grid-cols-[5rem_minmax(0,1fr)]">
        {total > 1 && (
          <ul className="flex flex-col gap-2" aria-label={t.thumbnails}>
            {images.map((image, index) => (
              <li key={`${image.src ?? image.caption ?? "th"}-${index}`}>
                <button
                  type="button"
                  aria-pressed={index === active}
                  aria-label={t.show(index + 1, total)}
                  onClick={() => setActive(index)}
                  className={cn(
                    "block w-full border transition-colors",
                    index === active ? "border-ink" : "border-line hover:border-line-strong",
                  )}
                >
                  <ProductImage
                    image={image}
                    fallbackAlt={title}
                    compact
                    sizes="5rem"
                    className="border-0"
                  />
                </button>
              </li>
            ))}
          </ul>
        )}
        <ProductImage
          image={current}
          fallbackAlt={title}
          priority
          sizes="(min-width: 64rem) 40vw, 100vw"
          className={total > 1 ? undefined : "lg:col-span-2"}
        />
      </div>
    </div>
  );
}
