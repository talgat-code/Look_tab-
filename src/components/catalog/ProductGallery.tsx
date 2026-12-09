"use client";

import { useRef, useState, type ReactNode } from "react";
import { ru } from "@/content/ru";
import { cn } from "@/lib/cn";
import type { ProductImage as ProductImageData } from "@/types";
import { ProductImage } from "./ProductImage";

const t = ru.productPage.gallery;

interface ProductGalleryProps {
  images: readonly ProductImageData[];
  title: string;
  /** Бейджи в левом верхнем углу. */
  badges?: ReactNode;
  /** Кнопка в правом верхнем углу (избранное). */
  action?: ReactNode;
  className?: string;
}

const prefersReducedMotion = () =>
  typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/**
 * Галерея: лента кадров на всю ширину со snap-прокруткой (листается пальцем, колесом и
 * клавишами), точки и счётчик «1 / 4». На десктопе под ней миниатюры-кнопки.
 */
export function ProductGallery({ images, title, badges, action, className }: ProductGalleryProps) {
  const track = useRef<HTMLUListElement>(null);
  const [active, setActive] = useState(0);
  const total = images.length;

  function onScroll() {
    const el = track.current;
    if (!el || el.clientWidth === 0) return;
    setActive(Math.min(total - 1, Math.round(el.scrollLeft / el.clientWidth)));
  }

  function goTo(index: number) {
    const el = track.current;
    if (!el) return;
    el.scrollTo({
      left: index * el.clientWidth,
      behavior: prefersReducedMotion() ? "auto" : "smooth",
    });
    setActive(index);
  }

  return (
    <div className={cn("flex flex-col gap-3", className)} role="group" aria-label={t.label}>
      <div className="relative overflow-hidden rounded-lg">
        <ul
          ref={track}
          onScroll={onScroll}
          tabIndex={0}
          aria-label={t.label}
          className="scrollbar-none flex snap-x snap-mandatory overflow-x-auto"
        >
          {images.map((image, index) => (
            <li
              key={`${image.src ?? image.caption ?? "ph"}-${index}`}
              className="w-full shrink-0 snap-center"
              aria-label={t.photo(index + 1, total)}
            >
              <ProductImage
                image={image}
                fallbackAlt={title}
                priority={index === 0}
                sizes="(min-width: 64rem) 50vw, 100vw"
              />
            </li>
          ))}
        </ul>

        {badges && (
          <div className="absolute top-3 left-3 flex flex-col items-start gap-1">{badges}</div>
        )}
        {action && <div className="absolute top-3 right-3">{action}</div>}

        {total > 1 && (
          <>
            <div
              className="absolute bottom-3 left-1/2 flex -translate-x-1/2 gap-1.5 rounded-full bg-surface px-2 py-1.5"
              aria-hidden
            >
              {images.map((_, index) => (
                <span
                  key={index}
                  className={cn(
                    "size-1.5 rounded-full transition-colors",
                    index === active ? "bg-ink" : "bg-line-strong",
                  )}
                />
              ))}
            </div>
            <p
              className="absolute right-3 bottom-2.5 rounded-full bg-ink px-2.5 py-0.5 text-xs font-semibold text-paper figures"
              aria-live="polite"
            >
              <span className="sr-only">{t.label}: </span>
              {active + 1} / {total}
            </p>
          </>
        )}
      </div>

      {total > 1 && (
        <ul className="hidden gap-2 lg:flex" aria-label={t.thumbnails}>
          {images.map((image, index) => (
            <li key={`${image.src ?? image.caption ?? "th"}-${index}`} className="w-20">
              <button
                type="button"
                aria-pressed={index === active}
                aria-label={t.show(index + 1, total)}
                onClick={() => goTo(index)}
                className={cn(
                  "block w-full overflow-hidden rounded-md border-2 transition-colors",
                  index === active ? "border-brand" : "border-transparent hover:border-line-strong",
                )}
              >
                <ProductImage image={image} fallbackAlt={title} compact sizes="5rem" />
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
