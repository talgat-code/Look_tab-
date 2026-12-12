"use client";

import { ChevronLeft, ChevronRight, ImagePlus, Trash2 } from "lucide-react";
import Image from "next/image";
import { useRef, useState, useTransition } from "react";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { ru } from "@/content/ru";
import { productWebp } from "@/features/media/compress";
import type { DashboardProduct } from "@/types";
import { removeProductPhoto, reorderProductPhotos, uploadProductPhoto } from "./actions";

const t = ru.dashboard.editor;
const MAX_PHOTOS = 8;
const MAX_SOURCE_BYTES = 25 * 1024 * 1024;
const ACCEPT = "image/jpeg,image/png,image/webp,image/heic,image/heif,image/avif";

/**
 * Фото товара: выбор нескольких файлов (с телефона — из галереи или камеры), сжатие в браузере
 * до WebP 4:5, загрузка по одному с прогрессом, порядок стрелками, удаление.
 */
export function PhotoManager({
  product,
  readOnly,
}: {
  product: DashboardProduct;
  readOnly?: boolean;
}) {
  const [images, setImages] = useState(product.imageItems);
  const [error, setError] = useState<string | null>(null);
  const [progress, setProgress] = useState<{ done: number; total: number } | null>(null);
  const [pending, startTransition] = useTransition();
  const input = useRef<HTMLInputElement>(null);

  async function upload(files: File[]) {
    setError(null);
    const room = MAX_PHOTOS - images.length;
    if (room <= 0) return setError(t.errors.tooManyPhotos);
    const batch = files.slice(0, room);
    if (files.length > room) setError(t.errors.tooManyPhotos);
    setProgress({ done: 0, total: batch.length });
    for (const [index, file] of batch.entries()) {
      if (file.size > MAX_SOURCE_BYTES) {
        setError(t.errors.photoTooBig);
        continue;
      }
      const blob = await productWebp(file);
      if (!blob) {
        setError(t.errors.photoType);
        continue;
      }
      const form = new FormData();
      form.set("photo", new File([blob], "photo.webp", { type: "image/webp" }));
      form.set("alt", `${product.title}, ${t.photoAlt(images.length + index + 1).toLowerCase()}`);
      const result = await uploadProductPhoto(product.id, form);
      if (result.ok) setImages(result.product.imageItems);
      else setError(result.error);
      setProgress({ done: index + 1, total: batch.length });
    }
    setProgress(null);
  }

  function move(index: number, delta: number) {
    const next = [...images];
    const [item] = next.splice(index, 1);
    next.splice(index + delta, 0, item!);
    setImages(next);
    startTransition(async () => {
      const result = await reorderProductPhotos(
        product.id,
        next.map((i) => i.id),
      );
      if (result.ok) setImages(result.product.imageItems);
      else setError(result.error);
    });
  }

  function remove(id: string) {
    startTransition(async () => {
      const result = await removeProductPhoto(product.id, id);
      if (result.ok) setImages(result.product.imageItems);
      else setError(result.error);
    });
  }

  const busy = pending || progress !== null;

  return (
    <div className="flex flex-col gap-4">
      <p className="text-sm text-muted">{t.photosHint}</p>
      {images.length > 0 && (
        <ol className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          {images.map((image, index) => (
            <li key={image.id} className="flex flex-col gap-2">
              <div className="relative aspect-4/5 overflow-hidden rounded-md bg-paper-deep">
                {image.url && (
                  <Image
                    src={image.url}
                    alt={image.alt || t.photoAlt(index + 1)}
                    fill
                    sizes="(min-width: 640px) 25vw, 50vw"
                    className="object-cover"
                  />
                )}
                {index === 0 && <Badge className="absolute top-2 left-2">{t.cover}</Badge>}
              </div>
              {!readOnly && (
                <div className="flex items-center justify-between">
                  <div className="flex">
                    <button
                      type="button"
                      className="inline-flex size-11 items-center justify-center rounded-full hover:bg-paper-deep disabled:opacity-40"
                      aria-label={t.moveLeft(index + 1)}
                      disabled={busy || index === 0}
                      onClick={() => move(index, -1)}
                    >
                      <ChevronLeft className="size-5" aria-hidden />
                    </button>
                    <button
                      type="button"
                      className="inline-flex size-11 items-center justify-center rounded-full hover:bg-paper-deep disabled:opacity-40"
                      aria-label={t.moveRight(index + 1)}
                      disabled={busy || index === images.length - 1}
                      onClick={() => move(index, 1)}
                    >
                      <ChevronRight className="size-5" aria-hidden />
                    </button>
                  </div>
                  <button
                    type="button"
                    className="inline-flex size-11 items-center justify-center rounded-full text-danger hover:bg-paper-deep disabled:opacity-40"
                    aria-label={t.removePhoto(index + 1)}
                    disabled={busy}
                    onClick={() => remove(image.id)}
                  >
                    <Trash2 className="size-5" aria-hidden />
                  </button>
                </div>
              )}
            </li>
          ))}
        </ol>
      )}
      {!readOnly && images.length < MAX_PHOTOS && (
        <div className="flex flex-wrap items-center gap-3">
          <input
            ref={input}
            type="file"
            accept={ACCEPT}
            multiple
            className="sr-only"
            tabIndex={-1}
            aria-hidden
            onChange={(event) => {
              const files = [...(event.target.files ?? [])];
              event.target.value = "";
              if (files.length > 0) void upload(files);
            }}
          />
          <Button
            variant="secondary"
            loading={progress !== null}
            disabled={busy}
            iconStart={<ImagePlus className="size-5" aria-hidden />}
            onClick={() => input.current?.click()}
          >
            {t.addPhotos}
          </Button>
          <p className="text-sm text-muted" aria-live="polite">
            {progress ? t.uploading(progress.done, progress.total) : ""}
          </p>
        </div>
      )}
      {error && (
        <p role="alert" className="text-sm font-medium text-danger">
          {error}
        </p>
      )}
    </div>
  );
}
