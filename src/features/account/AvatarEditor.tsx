"use client";

import Image from "next/image";
import { Camera, Trash2, UserRound } from "lucide-react";
import { useRef, useState, useTransition } from "react";
import { Button } from "@/components/ui/Button";
import { ru } from "@/content/ru";
import { removeAvatar, uploadAvatar } from "./actions";
import { squareWebp } from "@/features/media/compress";

const t = ru.profilePage.avatar;
const MAX_SOURCE_BYTES = 15 * 1024 * 1024;

/** Аватар: выбор с телефона или компьютера, сжатие до 256×256 WebP в браузере. */
export function AvatarEditor({ url, name }: { url: string | null; name: string }) {
  const [current, setCurrent] = useState(url);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const input = useRef<HTMLInputElement>(null);

  function onFile(file: File | undefined) {
    if (!file) return;
    setError(null);
    if (!/^image\/(jpeg|png|webp|heic|heif|avif)$/.test(file.type)) return setError(t.wrongType);
    if (file.size > MAX_SOURCE_BYTES) return setError(t.tooBig);
    startTransition(async () => {
      const blob = await squareWebp(file).catch(() => null);
      if (!blob) return setError(t.wrongType);
      const form = new FormData();
      form.set("avatar", new File([blob], "avatar.webp", { type: "image/webp" }));
      const result = await uploadAvatar(form);
      if (result.ok) setCurrent(result.url);
      else setError(result.error);
    });
  }

  return (
    <div className="flex items-center gap-4">
      <div className="relative size-20 shrink-0 overflow-hidden rounded-full bg-paper-deep">
        {current ? (
          // Аватар уже 256×256 WebP из Storage: оптимизатор не нужен.
          <Image
            src={current}
            alt={t.alt}
            width={80}
            height={80}
            unoptimized
            className="size-full object-cover"
          />
        ) : (
          <span
            className="flex size-full items-center justify-center text-xl font-bold text-muted"
            aria-hidden
          >
            {name ? name.slice(0, 1).toUpperCase() : <UserRound className="size-8" />}
          </span>
        )}
      </div>
      <div className="flex flex-col items-start gap-1">
        <input
          ref={input}
          type="file"
          accept="image/jpeg,image/png,image/webp,image/heic,image/avif"
          className="sr-only"
          tabIndex={-1}
          aria-hidden
          onChange={(event) => {
            onFile(event.target.files?.[0]);
            event.target.value = "";
          }}
        />
        <Button
          variant="secondary"
          size="sm"
          loading={pending}
          iconStart={<Camera className="size-4" aria-hidden />}
          onClick={() => input.current?.click()}
        >
          {pending ? t.uploading : t.change}
        </Button>
        {current && !pending && (
          <Button
            variant="ghost"
            size="sm"
            iconStart={<Trash2 className="size-4" aria-hidden />}
            onClick={() =>
              startTransition(async () => {
                const result = await removeAvatar();
                if (result.ok) setCurrent(null);
                else setError(result.error);
              })
            }
          >
            {t.remove}
          </Button>
        )}
        {error && (
          <p role="alert" className="text-xs font-medium text-danger">
            {error}
          </p>
        )}
      </div>
    </div>
  );
}
