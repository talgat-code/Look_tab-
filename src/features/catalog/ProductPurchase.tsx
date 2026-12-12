"use client";

import { MessageCircle, Phone } from "lucide-react";
import { useId, useState } from "react";
import { SizeChart } from "@/components/catalog/SizeChart";
import { SizePicker } from "@/components/catalog/SizePicker";
import { ButtonLink } from "@/components/ui/Button";
import { ru } from "@/content/ru";
import { buildAvailabilityLink } from "@/features/stores/contact-links";
import { track } from "@/features/tracking/client";
import { cn } from "@/lib/cn";
import { isLightColor } from "@/lib/colors";
import { formatPrice } from "@/lib/format-price";
import { getAllSizes } from "@/lib/product";
import type { ProductWithStore } from "@/types";

const t = ru.productPage;
const LETTER_SIZES = new Set(t.sizeChart.rows.map(([size]) => size as string));

interface ProductPurchaseProps {
  product: ProductWithStore;
  /** Полная ссылка на товар: уходит в сообщение магазину. */
  url: string;
}

/**
 * Покупательский блок: цвет, размер и «Написать в WhatsApp».
 *
 * - Размеры показываются все; недоступные в выбранном цвете видны, но неактивны.
 * - Цвета без единого размера в наличии неактивны.
 * - Выбранные размер, цвет и ссылка на товар подставляются в сообщение магазину.
 * - На телефоне панель с ценой и кнопкой прилипает к низу экрана.
 */
export function ProductPurchase({ product, url }: ProductPurchaseProps) {
  const colorGroup = useId();
  const colors = product.colors.map((option) => option.slug);
  const colorBySlug = new Map(product.colors.map((option) => [option.slug, option]));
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
  const hasLetterSizes = sizeOptions.some((option) => LETTER_SIZES.has(option.size));

  const link = buildAvailabilityLink(product.store, product, {
    size: selectedSize,
    color: colors.length > 1 ? colorBySlug.get(color)?.title : undefined,
    url,
  });
  const isWhatsapp = link.kind === "whatsapp";

  return (
    <div className="flex flex-col gap-5">
      {colors.length > 0 && (
        <fieldset>
          <legend className="mb-2 text-base font-semibold">
            {t.colorLabel(colorBySlug.get(color)?.title ?? "")}
          </legend>
          <div className="flex flex-wrap gap-2">
            {colors.map((option) => {
              const id = `${colorGroup}-${option}`;
              const { title, hex } = colorBySlug.get(option)!;
              const inStock = colorHasStock(option);
              return (
                <div key={option} className="relative">
                  <input
                    id={id}
                    type="radio"
                    name={colorGroup}
                    value={option}
                    checked={option === color}
                    disabled={!inStock}
                    onChange={() => setColor(option)}
                    className="peer sr-only"
                  />
                  <label
                    htmlFor={id}
                    title={title}
                    className={cn(
                      "flex size-11 cursor-pointer items-center justify-center rounded-full border-2 border-transparent transition-colors",
                      "peer-checked:border-brand hover:border-line-strong",
                      "peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-ink",
                      "peer-disabled:cursor-not-allowed peer-disabled:opacity-40",
                    )}
                  >
                    <span
                      aria-hidden
                      className={cn(
                        "size-8 rounded-full",
                        isLightColor(hex) && "border border-line-strong",
                      )}
                      style={{ backgroundColor: hex }}
                    />
                    <span className="sr-only">
                      {title}
                      {!inStock && ` — ${t.colorSoldOut}`}
                    </span>
                  </label>
                </div>
              );
            })}
          </div>
        </fieldset>
      )}

      <SizePicker
        sizes={sizeOptions}
        value={selectedSize ?? ""}
        onValueChange={setSize}
        name="size"
        legend={t.sizeGroup}
        aside={hasLetterSizes ? <SizeChart highlight={selectedSize} /> : undefined}
      />
      <p className="-mt-3 text-sm text-muted" aria-live="polite">
        {selectedSize ? t.sizeChosen(selectedSize) : t.chooseSize}
      </p>

      <div
        className={cn(
          "flex items-center gap-4 bg-surface max-md:fixed max-md:inset-x-0 max-md:bottom-0 max-md:z-40 max-md:rounded-t-xl max-md:px-gutter max-md:pt-3 max-md:pb-safe-3 max-md:shadow-bar",
          "md:rounded-lg md:p-4 md:shadow-card",
        )}
      >
        <div className="shrink-0">
          <p className="text-xs text-muted">{t.totalPrice}</p>
          <p className="text-xl font-bold figures">{formatPrice(product.price)}</p>
        </div>
        <ButtonLink
          href={link.href}
          onClick={() =>
            track("contact_click", {
              productId: product.id,
              storeId: product.store.id,
              source: "product",
            })
          }
          target={isWhatsapp ? "_blank" : undefined}
          rel={isWhatsapp ? "noopener noreferrer" : undefined}
          size="lg"
          className="min-w-0 flex-1 px-4"
          iconStart={
            isWhatsapp ? (
              <MessageCircle className="size-5" aria-hidden />
            ) : (
              <Phone className="size-5" aria-hidden />
            )
          }
        >
          {isWhatsapp ? t.writeWhatsapp : t.callStore}
          {isWhatsapp && <span className="sr-only"> ({ru.common.opensInNewTab})</span>}
        </ButtonLink>
      </div>
      <p className="text-xs text-muted max-md:hidden">
        {isWhatsapp ? t.askViaWhatsapp : t.askViaPhone}
      </p>
    </div>
  );
}
