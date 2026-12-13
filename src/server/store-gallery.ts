import { readdirSync } from "node:fs";
import path from "node:path";

/**
 * Фото из бутика без цен (витрина, примерки): public/images/stores/<slug>/gallery/1.webp, 2.webp, …
 * Показываются на странице магазина, пока вещи не заведены в каталог с ценами и размерами.
 * Нет папки — пустой список.
 */
const IMAGE_FILE = /^(\d+)\.(jpe?g|png|webp|avif)$/i;

interface Options {
  publicDir?: string;
  cache?: boolean;
}

export function createStoreGalleryResolver({
  publicDir = path.join(process.cwd(), "public"),
  cache = process.env.NODE_ENV === "production",
}: Options = {}) {
  const remembered = new Map<string, string[]>();

  return function storeGallery(slug: string): string[] {
    if (!/^[a-z0-9-]{2,60}$/.test(slug)) return [];
    if (cache && remembered.has(slug)) return remembered.get(slug)!;
    let files: string[] = [];
    try {
      files = readdirSync(path.join(publicDir, "images", "stores", slug, "gallery"))
        .filter((name) => IMAGE_FILE.test(name))
        .sort((a, b) => parseInt(a, 10) - parseInt(b, 10));
    } catch {
      // Папки нет: у магазина нет фото без цен.
    }
    const urls = files.map((file) => `/images/stores/${slug}/gallery/${encodeURIComponent(file)}`);
    if (cache) remembered.set(slug, urls);
    return urls;
  };
}
