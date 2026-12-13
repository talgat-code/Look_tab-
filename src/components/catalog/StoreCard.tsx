import { AtSign, ChevronRight, MapPin } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { cn } from "@/lib/cn";
import type { Store } from "@/types";

interface StoreCardProps {
  store: Pick<Store, "name" | "address" | "logo" | "instagram">;
  href: string;
  /** «8 вещей» — уже со склонением. */
  meta?: string;
  /** Компактная строка (страница товара) вместо карточки с крупным лого. */
  variant?: "card" | "row";
  headingLevel?: 2 | 3;
  className?: string;
}

/** Инициалы для магазина без логотипа: «Step Bright» → «SB». */
function initials(name: string): string {
  return name
    .split(/\s+/)
    .filter((word) => /\p{L}/u.test(word))
    .slice(0, 2)
    .map((word) => word[0]!.toUpperCase())
    .join("");
}

function StoreLogo({ store, size }: { store: StoreCardProps["store"]; size: "sm" | "lg" }) {
  const box = size === "lg" ? "size-16" : "size-12";
  if (store.logo) {
    return (
      <Image
        src={store.logo}
        alt=""
        width={128}
        height={128}
        className={cn(box, "shrink-0 rounded-md bg-paper-deep object-cover")}
      />
    );
  }
  return (
    <span
      aria-hidden
      className={cn(
        box,
        "inline-flex shrink-0 items-center justify-center rounded-md bg-ink text-sm font-bold text-paper",
      )}
    >
      {initials(store.name)}
    </span>
  );
}

export function StoreCard({
  store,
  href,
  meta,
  variant = "card",
  headingLevel = 3,
  className,
}: StoreCardProps) {
  const Heading = headingLevel === 2 ? "h2" : "h3";

  if (variant === "row") {
    return (
      <div
        className={cn(
          "relative flex items-center gap-3 rounded-lg border border-line bg-surface p-3 transition-colors hover:border-ink",
          className,
        )}
      >
        <StoreLogo store={store} size="sm" />
        <div className="min-w-0 flex-1">
          <Heading className="text-base font-semibold">
            <Link href={href} className="after:absolute after:inset-0">
              {store.name}
            </Link>
          </Heading>
          <p className="truncate text-sm text-muted">{store.address}</p>
        </div>
        <ChevronRight className="size-5 shrink-0 text-muted" aria-hidden />
      </div>
    );
  }

  return (
    <article
      className={cn(
        "relative flex h-full flex-col gap-3 rounded-lg bg-surface p-4 shadow-card transition-shadow hover:shadow-raised",
        className,
      )}
    >
      <StoreLogo store={store} size="lg" />
      <div className="flex flex-1 flex-col gap-1">
        <Heading className="text-lg leading-snug font-bold">
          <Link href={href} className="after:absolute after:inset-0 hover:underline">
            {store.name}
          </Link>
        </Heading>
        {store.address ? (
          <p className="flex items-start gap-1.5 text-sm text-muted">
            <MapPin className="mt-0.5 size-4 shrink-0" aria-hidden />
            <span className="line-clamp-2">{store.address}</span>
          </p>
        ) : (
          store.instagram && (
            <p className="flex items-start gap-1.5 text-sm text-muted">
              <AtSign className="mt-0.5 size-4 shrink-0" aria-hidden />
              <span className="line-clamp-1">{store.instagram}</span>
            </p>
          )
        )}
      </div>
      {meta && <p className="text-sm font-semibold text-brand figures">{meta}</p>}
    </article>
  );
}
