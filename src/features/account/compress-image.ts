"use client";

/**
 * Сжатие фото в браузере: квадрат по центру, WebP. Перерисовка на canvas заодно
 * убирает EXIF (в том числе геометку телефона). Возвращает null, если браузер не умеет WebP.
 */
export async function squareWebp(file: File, size = 256, quality = 0.85): Promise<Blob | null> {
  const bitmap = await createImageBitmap(file);
  try {
    const side = Math.min(bitmap.width, bitmap.height);
    const canvas = document.createElement("canvas");
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext("2d");
    if (!ctx) return null;
    ctx.imageSmoothingQuality = "high";
    ctx.drawImage(
      bitmap,
      (bitmap.width - side) / 2,
      (bitmap.height - side) / 2,
      side,
      side,
      0,
      0,
      size,
      size,
    );
    const blob = await new Promise<Blob | null>((resolve) =>
      canvas.toBlob(resolve, "image/webp", quality),
    );
    return blob?.type === "image/webp" ? blob : null;
  } finally {
    bitmap.close();
  }
}
