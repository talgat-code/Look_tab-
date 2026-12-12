"use client";

import { Eye, EyeOff, Pencil, Plus, Trash2 } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { useState, useTransition } from "react";
import { PriceTag } from "@/components/catalog/PriceTag";
import { Badge } from "@/components/ui/Badge";
import { Button, ButtonLink } from "@/components/ui/Button";
import { EmptyState } from "@/components/ui/EmptyState";
import { HangerIcon } from "@/components/ui/HangerIcon";
import { Notice } from "@/components/ui/Notice";
import { routes } from "@/config/navigation";
import { ru } from "@/content/ru";
import { cn } from "@/lib/cn";
import { isLightColor } from "@/lib/colors";
import { formatRelativeDate } from "@/lib/format-date";
import { isStale } from "@/lib/product";
import type { Color, DashboardProduct } from "@/types";
import { deleteProduct, setProductStatus, setVariantStock, type ProductResult } from "./actions";

const t = ru.dashboard.products;

interface ProductListProps {
  products: readonly DashboardProduct[];
  colors: readonly Color[];
  /** Изменения запрещены (магазин заблокирован). */
  readOnly?: boolean;
}

/**
 * Товары магазина. Главное действие — наличие размера в одно нажатие: продали последний M —
 * нажали «M», и покупатели сразу видят, что его нет.
 */
export function ProductList({ products: initial, colors, readOnly = false }: ProductListProps) {
  const [products, setProducts] = useState(initial);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const [, startTransition] = useTransition();
  const colorBySlug = new Map(colors.map((c) => [c.slug, c]));
  const now = new Date();

  function apply(id: string, run: () => Promise<ProductResult>) {
    setBusy(id);
    setError(null);
    startTransition(async () => {
      const result = await run();
      setBusy(null);
      if (result.ok) {
        setProducts((list) => list.map((p) => (p.id === id ? result.product : p)));
      } else setError(result.error);
    });
  }

  function remove(product: DashboardProduct) {
    if (!window.confirm(t.deleteConfirm(product.title))) return;
    setBusy(product.id);
    startTransition(async () => {
      const result = await deleteProduct(product.id);
      setBusy(null);
      if (result.ok) setProducts((list) => list.filter((p) => p.id !== product.id));
      else setError(t.failed);
    });
  }

  if (products.length === 0) {
    return (
      <EmptyState
        compact
        icon={<HangerIcon />}
        title={t.empty.title}
        description={t.empty.text}
        action={
          readOnly ? undefined : (
            <ButtonLink
              href={routes.dashboardNewProduct}
              iconStart={<Plus className="size-5" aria-hidden />}
            >
              {t.add}
            </ButtonLink>
          )
        }
      />
    );
  }

  return (
    <div className="flex flex-col gap-3">
      {error && (
        <Notice tone="error" role="alert">
          {error}
        </Notice>
      )}
      <ul className="flex flex-col gap-3">
        {products.map((product) => {
          const cover = product.imageItems[0]?.url ?? null;
          const stale = product.status !== "hidden" && isStale(product, now);
          const hidden = product.status === "hidden";
          return (
            <li
              key={product.id}
              aria-busy={busy === product.id || undefined}
              className={cn(
                "flex flex-col gap-4 rounded-lg bg-surface p-4 shadow-card transition-opacity",
                busy === product.id && "opacity-60",
              )}
            >
              <div className="flex gap-4">
                <Link
                  href={routes.dashboardProduct(product.id)}
                  className="relative aspect-4/5 w-20 shrink-0 overflow-hidden rounded-md bg-paper-deep"
                  aria-label={`${t.edit}: ${product.title}`}
                >
                  {cover ? (
                    <Image src={cover} alt="" fill sizes="80px" className="object-cover" />
                  ) : (
                    <span className="flex size-full items-center justify-center text-muted">
                      <HangerIcon className="size-7" aria-hidden />
                    </span>
                  )}
                </Link>
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <Badge tone={product.status === "active" ? "brand" : "outline"}>
                      {t.status[product.status]}
                    </Badge>
                    {product.moderation === "blocked" && (
                      <Badge tone="sale">{t.moderationBlocked}</Badge>
                    )}
                  </div>
                  <h3 className="mt-1 truncate text-base font-medium">
                    <Link
                      href={routes.dashboardProduct(product.id)}
                      className="hover:text-brand hover:underline"
                    >
                      {product.title}
                    </Link>
                  </h3>
                  <PriceTag price={product.price} oldPrice={product.oldPrice} size="sm" />
                  <p className={cn("mt-1 text-xs", stale ? "text-danger" : "text-muted")}>
                    {t.updated(formatRelativeDate(product.updatedAt, now))}
                  </p>
                </div>
              </div>

              {product.variants.length > 0 && (
                <div
                  role="group"
                  aria-label={t.sizesLabel(product.title)}
                  className="flex flex-wrap gap-2"
                >
                  {product.variants.map((v) => {
                    const color = colorBySlug.get(v.color);
                    return (
                      <button
                        key={`${v.size}-${v.color}`}
                        type="button"
                        aria-pressed={v.inStock}
                        aria-label={t.sizeToggle(v.size, color?.title ?? v.color, v.inStock)}
                        disabled={readOnly || busy === product.id}
                        onClick={() =>
                          apply(product.id, () =>
                            setVariantStock(product.id, v.size, v.color, !v.inStock),
                          )
                        }
                        className={cn(
                          "inline-flex h-11 min-w-11 items-center justify-center gap-2 rounded-full border px-3 text-sm font-medium figures transition-colors",
                          v.inStock
                            ? "border-brand bg-brand-soft text-ink hover:border-brand-deep"
                            : "border-line bg-paper-deep text-muted line-through hover:border-ink",
                          "disabled:cursor-not-allowed",
                        )}
                      >
                        {color && (
                          <span
                            aria-hidden
                            className={cn(
                              "size-3 rounded-full",
                              isLightColor(color.hex) && "ring-1 ring-line-strong",
                            )}
                            style={{ backgroundColor: color.hex }}
                          />
                        )}
                        {v.size}
                      </button>
                    );
                  })}
                </div>
              )}

              {!readOnly && (
                <div className="flex flex-wrap gap-2 border-t border-line pt-3">
                  <ButtonLink
                    href={routes.dashboardProduct(product.id)}
                    variant="secondary"
                    size="sm"
                    iconStart={<Pencil className="size-4" aria-hidden />}
                  >
                    {t.edit}
                  </ButtonLink>
                  <Button
                    variant="ghost"
                    size="sm"
                    iconStart={
                      hidden ? (
                        <Eye className="size-4" aria-hidden />
                      ) : (
                        <EyeOff className="size-4" aria-hidden />
                      )
                    }
                    onClick={() =>
                      apply(product.id, () =>
                        setProductStatus(product.id, hidden ? "active" : "hidden"),
                      )
                    }
                  >
                    {hidden ? t.show : t.hide}
                  </Button>
                  <Button
                    variant="ghost"
                    size="sm"
                    className="ml-auto text-danger"
                    iconStart={<Trash2 className="size-4" aria-hidden />}
                    onClick={() => remove(product)}
                  >
                    {t.delete}
                  </Button>
                </div>
              )}
            </li>
          );
        })}
      </ul>
    </div>
  );
}
