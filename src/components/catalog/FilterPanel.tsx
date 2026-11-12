"use client";

import { useState } from "react";
import { ru } from "@/content/ru";
import { TENGE_SIGN } from "@/lib/format-price";
import type { City, ProductQuery } from "@/types";
import { Checkbox } from "../ui/Checkbox";
import { Chip } from "../ui/Chip";
import { Input } from "../ui/Input";
import { Select } from "../ui/Select";

const t = ru.catalogPage;

/** Условия, которыми управляет панель. Текст поиска и сортировка живут вне её. */
export type FilterValue = Pick<
  ProductQuery,
  "city" | "styles" | "sizes" | "priceMin" | "priceMax" | "onlyDiscounted" | "onlyLastSize"
>;

interface FilterPanelProps {
  value: FilterValue;
  onChange: (next: FilterValue) => void;
  styleOptions: readonly { slug: string; title: string }[];
  sizeOptions: readonly string[];
  cities: readonly City[];
  defaultCity: string;
  /**
   * Когда применять цену. «change» — на каждый ввод (шторка с живым счётчиком);
   * «commit» — по уходу из поля или Enter (боковая панель: иначе каждая цифра = переход).
   */
  priceMode?: "change" | "commit";
  /** Префикс id полей: боковая панель и шторка могут быть на странице одновременно. */
  idPrefix: string;
  className?: string;
}

const toggle = (list: readonly string[] | undefined, item: string): string[] | undefined => {
  const current = list ?? [];
  const next = current.includes(item) ? current.filter((x) => x !== item) : [...current, item];
  return next.length > 0 ? next : undefined;
};

const parsePrice = (raw: string): number | undefined => {
  const digits = raw.replace(/\D/g, "");
  return digits === "" ? undefined : Number(digits);
};

/**
 * Поле суммы. Хранит набранный текст отдельно от значения фильтра, чтобы не терять фокус
 * и каретку, когда родитель обновляет адрес. Внешнее изменение значения (сброс) подтягивается.
 */
function PriceField({
  id,
  label,
  value,
  mode,
  onCommit,
}: {
  id: string;
  label: string;
  value: number | undefined;
  mode: "change" | "commit";
  onCommit: (next: number | undefined) => void;
}) {
  const [text, setText] = useState(value === undefined ? "" : String(value));
  const [seen, setSeen] = useState(value);

  // Значение изменилось снаружи (сброс, чип): показываем его. Делается во время рендера,
  // как рекомендует React вместо эффекта.
  if (seen !== value) {
    setSeen(value);
    if (parsePrice(text) !== value) setText(value === undefined ? "" : String(value));
  }

  const commit = () => {
    const parsed = parsePrice(text);
    if (parsed !== value) onCommit(parsed);
  };

  return (
    <Input
      id={id}
      label={label}
      type="text"
      inputMode="numeric"
      autoComplete="off"
      className="figures"
      value={text}
      onChange={(event) => {
        const next = event.target.value.replace(/\D/g, "").slice(0, 8);
        setText(next);
        if (mode === "change") onCommit(parsePrice(next));
      }}
      onBlur={mode === "commit" ? commit : undefined}
      onKeyDown={
        mode === "commit"
          ? (event) => {
              if (event.key === "Enter") {
                event.preventDefault();
                commit();
              }
            }
          : undefined
      }
    />
  );
}

/**
 * Панель фильтров каталога (контролируемая): состояние хранит родитель. Боковая панель
 * связывает его с адресом страницы, мобильная шторка держит черновик до кнопки «Показать».
 */
export function FilterPanel({
  value,
  onChange,
  styleOptions,
  sizeOptions,
  cities,
  defaultCity,
  priceMode = "commit",
  idPrefix,
  className,
}: FilterPanelProps) {
  const patch = (next: Partial<FilterValue>) => onChange({ ...value, ...next });

  return (
    <div className={className}>
      <div className="flex flex-col gap-7">
        <Select
          id={`${idPrefix}-city`}
          label={t.city}
          value={value.city ?? defaultCity}
          onChange={(event) =>
            patch({ city: event.target.value === defaultCity ? undefined : event.target.value })
          }
        >
          {cities.map((city) => (
            <option key={city.slug} value={city.slug} disabled={!city.available}>
              {t.cityOption(city.name, !city.available)}
            </option>
          ))}
        </Select>

        <fieldset>
          <legend className="mb-2 label-mono text-muted">{t.styleGroup}</legend>
          <div className="flex flex-wrap gap-2">
            {styleOptions.map((style) => (
              <Chip
                key={style.slug}
                selected={value.styles?.includes(style.slug) ?? false}
                onClick={() => patch({ styles: toggle(value.styles, style.slug) })}
              >
                {style.title}
              </Chip>
            ))}
          </div>
        </fieldset>

        <fieldset>
          <legend className="mb-2 label-mono text-muted">{t.sizeGroup}</legend>
          <div className="flex flex-wrap gap-2">
            {sizeOptions.map((size) => (
              <Chip
                key={size}
                mono
                selected={value.sizes?.includes(size) ?? false}
                onClick={() => patch({ sizes: toggle(value.sizes, size) })}
              >
                {size}
              </Chip>
            ))}
          </div>
        </fieldset>

        <fieldset>
          <legend className="mb-2 label-mono text-muted">{t.priceGroup}</legend>
          <div className="grid grid-cols-2 gap-3">
            <PriceField
              id={`${idPrefix}-price-min`}
              label={`${t.priceFrom}, ${TENGE_SIGN}`}
              value={value.priceMin}
              mode={priceMode}
              onCommit={(priceMin) => patch({ priceMin })}
            />
            <PriceField
              id={`${idPrefix}-price-max`}
              label={`${t.priceTo}, ${TENGE_SIGN}`}
              value={value.priceMax}
              mode={priceMode}
              onCommit={(priceMax) => patch({ priceMax })}
            />
          </div>
        </fieldset>

        <div className="flex flex-col">
          <Checkbox
            label={t.onlyDiscounted}
            checked={value.onlyDiscounted ?? false}
            onChange={(event) => patch({ onlyDiscounted: event.target.checked || undefined })}
          />
          <Checkbox
            label={t.onlyLastSize}
            checked={value.onlyLastSize ?? false}
            onChange={(event) => patch({ onlyLastSize: event.target.checked || undefined })}
          />
        </div>
      </div>
    </div>
  );
}
