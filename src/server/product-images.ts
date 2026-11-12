import { readdirSync } from "node:fs";
import path from "node:path";
import { ru } from "@/content/ru";
import type { Product, ProductImage } from "@/types";

/**
 * Соглашение о фото: public/images/products/<slug>/1.jpg, 2.jpg, … (также png, webp, avif).
 * Порядок по номеру. Если папки или файлов нет, остаются плейсхолдеры из данных товара.
 * Когда фото переедут в хранилище, заменяется только эта функция.
 */
const IMAGE_FILE = /^(\d+)\.(jpe?g|png|webp|avif)$/i;
const URL_ROOT = "/images/products";

interface ResolverOptions {
  /** Корень статики; по умолчанию <cwd>/public. */
  publicDir?: string;
  /** Запоминать результат (production). В dev файлы подхватываются сразу. */
  cache?: boolean;
}

export function createImageResolver({
  publicDir = path.join(process.cwd(), "public"),
  cache = process.env.NODE_ENV === "production",
}: ResolverOptions = {}) {
  const remembered = new Map<string, string[]>();

  function filesFor(slug: string): string[] {
    if (cache && remembered.has(slug)) return remembered.get(slug)!;
    let files: string[] = [];
    try {
      files = readdirSync(path.join(publicDir, "images", "products", slug))
        .filter((name) => IMAGE_FILE.test(name))
        .sort((a, b) => parseInt(a, 10) - parseInt(b, 10));
    } catch {
      // Папки нет — нормальная ситуация: фото ещё не загружены.
    }
    if (cache) remembered.set(slug, files);
    return files;
  }

  return function resolveProductImages(
    product: Pick<Product, "slug" | "title" | "images">,
  ): ProductImage[] {
    const files = filesFor(product.slug);
    if (files.length === 0) return product.images;
    return files.map((file, index) => ({
      src: `${URL_ROOT}/${encodeURIComponent(product.slug)}/${encodeURIComponent(file)}`,
      alt: ru.product.photoAlt(product.title, index + 1),
    }));
  };
}
