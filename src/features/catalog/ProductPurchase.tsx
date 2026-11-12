"use client";

import { MessageCircle, Phone } from "lucide-react";
import { useState } from "react";
import { SizePicker } from "@/components/catalog/SizePicker";
import { ButtonLink } from "@/components/ui/Button";
import { Chip } from "@/components/ui/Chip";
import { ru } from "@/content/ru";
import { FavoriteButton } from "@/features/favorites/FavoriteButton";
import { buildAvailabilityLink } from "@/features/stores/contact-links";
import { getAllSizes } from "@/lib/product";
import type { ProductWithStore } from "@/types";

const t = ru.productPage;

/**
 * Покупательский блок карточки: цвет, размер и «Уточнить наличие».
 *
 * - Размеры показываются все; недоступные в выбранном цвете видны, но неактивны.
 * - Цвета без единого размера в наличии неактивны.
 * - Выбранные размер и цвет подставляются в сообщение магазину.
 * - Ссылка внешняя: новая вкладка, rel="noopener noreferrer".
 */
export function ProductPurchase({ product }: { product: ProductWithStore }) {
  const colors = [...new Set(product.variants.map((variant) => variant.color))];
  const colorHasStock = (color: string) =>
    product.variants.some((variant) => variant.color === color && variant.inStock);

  const [color, setColor] = useState(() => colors.find(colorHasStock) ?? colors[0] ?? "");
  const [size, setSize] = useState<string | undefined>();

  const sizeOptions = getAllSizes(product).map((option) => ({
    size: option,
    inStock: product.variants.some(
      (variant) => variant.size === option && variant.color === color && variant.inStock,
    ),
  }));
  // Если после смены цвета выбранного размера нет, выбор сбрасывается: в сообщение не попадёт чужой размер.
  const selectedSize = sizeOptions.find((option) => option.size === size && option.inStock)?.size;

  const link = buildAvailabilityLink(product.store, product, {
    size: selectedSize,
    color: colors.length > 1 ? color : undefined,
  });
  const isWhatsapp = link.kind === "whatsapp";

  return (
    <div className="flex flex-col gap-6">
      {colors.length > 1 && (
        <fieldset>
          <legend className="mb-2 label-mono text-muted">
            {t.colorGroup}: <span className="text-ink normal-case">{color}</span>
          </legend>
          <div className="flex flex-wrap gap-2">
            {colors.map((option) => (
              <Chip
                key={option}
                selected={option === color}
                disabled={!colorHasStock(option)}
                title={colorHasStock(option) ? undefined : t.colorSoldOut}
                onClick={() => setColor(option)}
              >
                {option}
              </Chip>
            ))}
          </div>
        </fieldset>
      )}

      <SizePicker
        sizes={sizeOptions}
        value={selectedSize ?? ""}
        onValueChange={setSize}
        name="size"
        legend={t.sizeGroup}
      />
      <p className="-mt-3 text-sm text-muted" aria-live="polite">
        {selectedSize ? t.sizeChosen(selectedSize) : t.chooseSize}
      </p>

      <div className="flex flex-col gap-3 sm:flex-row sm:items-start">
        <div className="flex-1 sm:max-w-sm">
          <ButtonLink
            href={link.href}
            target={isWhatsapp ? "_blank" : undefined}
            rel={isWhatsapp ? "noopener noreferrer" : undefined}
            size="lg"
            className="w-full"
            iconStart={
              isWhatsapp ? (
                <MessageCircle className="size-5" aria-hidden />
              ) : (
                <Phone className="size-5" aria-hidden />
              )
            }
          >
            {t.askAvailability}
            {isWhatsapp && <span className="sr-only"> ({ru.common.opensInNewTab})</span>}
          </ButtonLink>
          <p className="mt-2 text-xs text-muted">{isWhatsapp ? t.askViaWhatsapp : t.askViaPhone}</p>
        </div>
        <FavoriteButton
          productId={product.id}
          title={product.title}
          withLabel
          className="h-14 sm:h-14"
        />
      </div>
    </div>
  );
}
