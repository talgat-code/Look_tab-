"use client";

/**
 * Сжатие фото в браузере: обрезка по центру под нужные пропорции и WebP.
 * Перерисовка на canvas заодно убирает EXIF (в том числе геометку телефона).
 * Возвращает null, если браузер не смог прочитать фото или не умеет WebP.
 */
export async function cropToWebp(
  file: Blob,
  width: number,
  height: number,
  quality = 0.82,
): Promise<Blob | null> {
  let bitmap: ImageBitmap;
  try {
    bitmap = await createImageBitmap(file);
  } catch {
    return null;
  }
  try {
    const target = width / height;
    const source = bitmap.width / bitmap.height;
    const sw = source > target ? bitmap.height * target : bitmap.width;
    const sh = source > target ? bitmap.height : bitmap.width / target;
    // Не растягиваем маленькие фото: итог не больше исходника.
    const scale = Math.min(1, sw / width);
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(width * scale);
    canvas.height = Math.round(height * scale);
    const ctx = canvas.getContext("2d");
    if (!ctx) return null;
    ctx.imageSmoothingQuality = "high";
    ctx.drawImage(
      bitmap,
      (bitmap.width - sw) / 2,
      (bitmap.height - sh) / 2,
      sw,
      sh,
      0,
      0,
      canvas.width,
      canvas.height,
    );
    const blob = await new Promise<Blob | null>((resolve) =>
      canvas.toBlob(resolve, "image/webp", quality),
    );
    return blob?.type === "image/webp" ? blob : null;
  } finally {
    bitmap.close();
  }
}

export const squareWebp = (file: Blob, size = 256) => cropToWebp(file, size, size, 0.85);

/** Фото товара 4:5: 1280×1600, при большом весе — качество ниже и 1080×1350. */
export async function productWebp(file: Blob, maxBytes = 900_000): Promise<Blob | null> {
  const attempts: [number, number, number][] = [
    [1280, 1600, 0.82],
    [1280, 1600, 0.7],
    [1080, 1350, 0.68],
  ];
  for (const [w, h, q] of attempts) {
    const blob = await cropToWebp(file, w, h, q);
    if (!blob) return null;
    if (blob.size <= maxBytes) return blob;
  }
  return null;
}
