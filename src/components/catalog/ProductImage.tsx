import { Shirt } from "lucide-react";
import Image from "next/image";
import { ru } from "@/content/ru";
import { cn } from "@/lib/cn";
import type { ProductImage as ProductImageData } from "@/types";

interface ProductImageProps {
  image?: ProductImageData;
  fallbackAlt: string;
  sizes?: string;
  priority?: boolean;
  compact?: boolean;
  className?: string;
}

const PALETTES = [
  { from: "#c9b8a8", to: "#a89279" },
  { from: "#b8c4c9", to: "#8ea3ad" },
  { from: "#c9bfb8", to: "#a89a8e" },
  { from: "#b8b8c9", to: "#9494ad" },
  { from: "#c2c9b8", to: "#a3ad8e" },
  { from: "#c9b8c2", to: "#ad8ea3" },
  { from: "#bfc9c4", to: "#96aba3" },
  { from: "#c9c4b8", to: "#ada396" },
  { from: "#b8c9c0", to: "#8ead9a" },
  { from: "#c4b8c9", to: "#a396ad" },
  { from: "#c9c0b8", to: "#ad9a8e" },
  { from: "#bcc9b8", to: "#98ad8e" },
] as const;

function hashString(str: string): number {
  let hash = 0;
  for (let i = 0; i < str.length; i++) {
    hash = ((hash << 5) - hash + str.charCodeAt(i)) | 0;
  }
  return Math.abs(hash);
}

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

  const palette = PALETTES[hashString(fallbackAlt) % PALETTES.length]!;

  return (
    <div
      role="img"
      aria-label={image?.alt ?? fallbackAlt}
      className={cn("relative flex aspect-[4/5] items-end overflow-hidden", className)}
      style={{
        background: `linear-gradient(160deg, ${palette.from} 0%, ${palette.to} 100%)`,
      }}
    >
      <div
        className="pointer-events-none absolute inset-0 opacity-[0.04]"
        style={{
          backgroundImage: `repeating-linear-gradient(45deg, transparent, transparent 8px, currentColor 8px, currentColor 9px)`,
        }}
      />
      {compact ? (
        <Shirt className="text-white/50 m-auto size-5" strokeWidth={1.25} aria-hidden />
      ) : (
        <div className="relative z-[1] flex w-full items-end justify-between p-3">
          <span className="text-white/70 label-mono">
            {image?.caption ?? ru.product.photoPending}
          </span>
          <Shirt className="text-white/50 size-5 shrink-0" strokeWidth={1.25} aria-hidden />
        </div>
      )}
    </div>
  );
}
