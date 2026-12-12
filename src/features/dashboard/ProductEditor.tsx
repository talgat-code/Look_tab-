"use client";

import { ArrowLeft } from "lucide-react";
import { useRouter } from "next/navigation";
import { useMemo, useState, useTransition } from "react";
import { Button, ButtonLink } from "@/components/ui/Button";
import { Chip } from "@/components/ui/Chip";
import { Input } from "@/components/ui/Input";
import { Notice } from "@/components/ui/Notice";
import { Select } from "@/components/ui/Select";
import { Textarea } from "@/components/ui/Textarea";
import { routes } from "@/config/navigation";
import { ru } from "@/content/ru";
import { cn } from "@/lib/cn";
import { isLightColor } from "@/lib/colors";
import { SIZE_SYSTEMS, sortSizes } from "@/lib/sizes";
import type { Category, Color, DashboardProduct, ProductStatus, StyleCollection } from "@/types";
import { saveProduct } from "./actions";
import { PhotoManager } from "./PhotoManager";

const t = ru.dashboard.editor;

interface ProductEditorProps {
  product: DashboardProduct | null;
  categories: readonly Category[];
  colors: readonly Color[];
  styles: readonly StyleCollection[];
  readOnly?: boolean;
}

type Errors = Record<string, string>;

/** Ключ варианта размер×цвет. */
const key = (size: string, color: string) => `${size}|${color}`;

/**
 * Карточка товара в кабинете: шаги сверху вниз (что за вещь → цена → размеры и цвета →
 * фото → публикация). Наличие существующих вариантов сохраняется; новые — «в наличии».
 */
export function ProductEditor({
  product,
  categories,
  colors,
  styles,
  readOnly,
}: ProductEditorProps) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [errors, setErrors] = useState<Errors>({});
  const [saved, setSaved] = useState(false);

  const [title, setTitle] = useState(product?.title ?? "");
  const [category, setCategory] = useState(product?.category ?? categories[0]?.slug ?? "");
  const [gender, setGender] = useState(product?.gender ?? "women");
  const [description, setDescription] = useState(product?.description ?? "");
  const [price, setPrice] = useState(product ? String(product.price) : "");
  const [oldPrice, setOldPrice] = useState(product?.oldPrice ? String(product.oldPrice) : "");
  const [chosenStyles, setChosenStyles] = useState<string[]>(product?.styles ?? []);
  const [chosenColors, setChosenColors] = useState<string[]>(() =>
    product ? [...new Set(product.variants.map((v) => v.color))] : [],
  );
  const [chosenSizes, setChosenSizes] = useState<string[]>(() =>
    product ? sortSizes([...new Set(product.variants.map((v) => v.size))]) : [],
  );
  const stock = useMemo(
    () => new Map(product?.variants.map((v) => [key(v.size, v.color), v.inStock]) ?? []),
    [product],
  );

  const system = categories.find((c) => c.slug === category)?.sizeSystem ?? "letter";
  // Размеры прежней сетки остаются видны, чтобы их можно было снять.
  const sizeOptions = sortSizes([...new Set([...SIZE_SYSTEMS[system], ...chosenSizes])]);
  const variants = chosenSizes.flatMap((size) =>
    chosenColors.map((color) => ({
      size,
      color,
      inStock: stock.get(key(size, color)) ?? true,
    })),
  );

  const toggle = (list: string[], value: string) =>
    list.includes(value) ? list.filter((v) => v !== value) : [...list, value];

  function submit(status: ProductStatus) {
    setSaved(false);
    startTransition(async () => {
      const result = await saveProduct(product?.id ?? null, {
        title,
        description,
        category,
        gender,
        price,
        oldPrice,
        status,
        styles: chosenStyles,
        variants,
      });
      if (!result.ok) {
        setErrors({ form: result.error, ...result.fieldErrors });
        return;
      }
      setErrors({});
      setSaved(true);
      if (!product) router.replace(routes.dashboardProduct(result.product.id));
      else router.refresh();
    });
  }

  const section = "flex flex-col gap-4 rounded-lg bg-surface p-5 shadow-card";
  const heading = "text-lg";

  return (
    <div className="flex flex-col gap-4">
      <ButtonLink
        href={routes.dashboard}
        variant="ghost"
        size="sm"
        className="self-start"
        iconStart={<ArrowLeft className="size-4" aria-hidden />}
      >
        {t.back}
      </ButtonLink>
      <h1 className="font-display text-display-md">{product ? t.editTitle : t.newTitle}</h1>

      <fieldset disabled={readOnly || pending} className="flex flex-col gap-4">
        <section aria-labelledby="step-main" className={section}>
          <h2 id="step-main" className={heading}>
            {t.steps.main}
          </h2>
          <Input
            label={t.title}
            placeholder={t.titlePlaceholder}
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            maxLength={120}
            required
            error={errors.title}
          />
          <div className="grid gap-4 sm:grid-cols-2">
            <Select
              label={t.category}
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              error={errors.category}
            >
              {categories.map((c) => (
                <option key={c.slug} value={c.slug}>
                  {c.title}
                </option>
              ))}
            </Select>
            <Select
              label={t.gender}
              value={gender}
              onChange={(e) => setGender(e.target.value as typeof gender)}
            >
              {(["women", "men", "unisex"] as const).map((g) => (
                <option key={g} value={g}>
                  {t.genders[g]}
                </option>
              ))}
            </Select>
          </div>
          <Textarea
            label={`${t.description} (${ru.common.optional})`}
            hint={t.descriptionHint}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            rows={4}
            maxLength={2000}
            error={errors.description}
          />
          <fieldset className="flex flex-col gap-2">
            <legend className="mb-2 text-sm font-medium">{t.styles}</legend>
            <div className="flex flex-wrap gap-2">
              {styles.map((s) => (
                <Chip
                  key={s.slug}
                  selected={chosenStyles.includes(s.slug)}
                  onClick={() => setChosenStyles((list) => toggle(list, s.slug))}
                >
                  {s.title}
                </Chip>
              ))}
            </div>
          </fieldset>
        </section>

        <section aria-labelledby="step-price" className={section}>
          <h2 id="step-price" className={heading}>
            {t.steps.price}
          </h2>
          <div className="grid gap-4 sm:grid-cols-2">
            <Input
              label={t.price}
              inputMode="numeric"
              value={price}
              onChange={(e) => setPrice(e.target.value.replace(/\D/g, ""))}
              required
              className="figures"
              error={errors.price}
            />
            <Input
              label={`${t.oldPrice} (${ru.common.optional})`}
              hint={t.oldPriceHint}
              inputMode="numeric"
              value={oldPrice}
              onChange={(e) => setOldPrice(e.target.value.replace(/\D/g, ""))}
              className="figures"
              error={errors.oldPrice}
            />
          </div>
        </section>

        <section aria-labelledby="step-sizes" className={section}>
          <h2 id="step-sizes" className={heading}>
            {t.steps.sizes}
          </h2>
          <fieldset>
            <legend className="mb-2 text-sm font-medium">{t.colors}</legend>
            <div className="flex flex-wrap gap-2">
              {colors.map((c) => (
                <Chip
                  key={c.slug}
                  selected={chosenColors.includes(c.slug)}
                  onClick={() => setChosenColors((list) => toggle(list, c.slug))}
                >
                  <span
                    aria-hidden
                    className={cn(
                      "size-3.5 rounded-full",
                      isLightColor(c.hex) && "ring-1 ring-line-strong",
                    )}
                    style={{ backgroundColor: c.hex }}
                  />
                  {c.title}
                </Chip>
              ))}
            </div>
          </fieldset>
          <fieldset>
            <legend className="mb-1 text-sm font-medium">{t.sizes}</legend>
            <p className="mb-2 text-xs text-muted">{t.sizesHint}</p>
            <div className="flex flex-wrap gap-2">
              {sizeOptions.map((size) => (
                <Chip
                  key={size}
                  mono
                  selected={chosenSizes.includes(size)}
                  onClick={() => setChosenSizes((list) => sortSizes(toggle(list, size)))}
                >
                  {size}
                </Chip>
              ))}
            </div>
          </fieldset>
          <p
            className={cn("text-sm", errors.variants ? "font-medium text-danger" : "text-muted")}
            aria-live="polite"
          >
            {errors.variants ?? t.combinations(variants.length)}
          </p>
        </section>

        <section aria-labelledby="step-photos" className={section}>
          <h2 id="step-photos" className={heading}>
            {t.steps.photos}
          </h2>
          {product ? (
            <PhotoManager product={product} readOnly={readOnly} />
          ) : (
            <p className="text-sm text-muted">{t.photosAfterSave}</p>
          )}
        </section>
      </fieldset>

      {!readOnly && (
        <section
          aria-labelledby="step-publish"
          className="bottom-bottom-nav sticky z-30 flex flex-col gap-3 rounded-lg bg-surface p-4 shadow-bar md:bottom-4"
        >
          <h2 id="step-publish" className="sr-only">
            {t.steps.publish}
          </h2>
          {errors.form && (
            <Notice tone="error" role="alert">
              {errors.form}
            </Notice>
          )}
          <div className="flex flex-wrap items-center gap-3" aria-live="polite">
            <Button
              size="lg"
              loading={pending}
              onClick={() =>
                submit(product?.status === "hidden" || !product ? "active" : product.status)
              }
            >
              {product && product.status !== "hidden" ? t.save : t.publishNow}
            </Button>
            <Button variant="secondary" disabled={pending} onClick={() => submit("hidden")}>
              {t.saveHidden}
            </Button>
            {saved && !pending && <p className="text-sm text-muted">{t.saved}</p>}
          </div>
        </section>
      )}
    </div>
  );
}
