"use client";

import { Check } from "lucide-react";
import { useState, type ReactNode } from "react";
import { ru } from "@/content/ru";
import { cn } from "@/lib/cn";
import { isLightColor } from "@/lib/colors";
import { TENGE_SIGN } from "@/lib/format-price";
import { plural } from "@/lib/plural";
import type { CatalogFacets, City, FacetOption, PriceRange, ProductQuery } from "@/types";
import { Checkbox } from "../ui/Checkbox";
import { Chip } from "../ui/Chip";
import { Input } from "../ui/Input";
import { Select } from "../ui/Select";

const t = ru.catalogPage;

/** Условия, которыми управляет панель. Текст поиска и сортировка живут вне её. */
export type FilterValue = Pick<
  ProductQuery,
  | "city"
  | "gender"
  | "category"
  | "styles"
  | "sizes"
  | "colors"
  | "stores"
  | "priceMin"
  | "priceMax"
  | "onlyDiscounted"
  | "onlyLastSize"
  | "onlyNew"
>;

/** Быстрый ценовой диапазон с готовой подписью и счётчиком. */
export interface PriceRangeChoice extends PriceRange {
  label: string;
  count: number;
}

interface FilterPanelProps {
  value: FilterValue;
  onChange: (next: FilterValue) => void;
  /** Значения фильтров со счётчиками. */
  facets: CatalogFacets;
  priceRanges: readonly PriceRangeChoice[];
  cities: readonly City[];
  defaultCity: string;
  /** Скрыть выбор магазина (страница одного магазина). */
  hideStores?: boolean;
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

const countLabel = (label: string, count: number) =>
  t.optionWithCount(label, count, plural(count, t.itemForms));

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

function Group({ legend, children }: { legend: string; children: ReactNode }) {
  return (
    <fieldset>
      <legend className="mb-2 text-sm font-semibold">{legend}</legend>
      {children}
    </fieldset>
  );
}

/** Число рядом с подписью чипа. Скринридер получает его в aria-label всего чипа. */
function Count({ value, selected }: { value: number; selected: boolean }) {
  return (
    <span aria-hidden className={cn("text-xs figures", selected ? "text-on-brand" : "text-muted")}>
      {value}
    </span>
  );
}

/** Чипы одного выбора («Все» + значения), например пол и категория. */
function SingleChoice({
  options,
  selected,
  label,
  onSelect,
}: {
  options: readonly FacetOption[];
  selected: string | undefined;
  label: (option: FacetOption) => string;
  onSelect: (value: string | undefined) => void;
}) {
  return (
    <div className="flex flex-wrap gap-2">
      <Chip selected={selected === undefined} onClick={() => onSelect(undefined)}>
        {t.anyOption}
      </Chip>
      {options.map((option) => {
        const isSelected = option.value === selected;
        return (
          <Chip
            key={option.value}
            selected={isSelected}
            disabled={option.count === 0 && !isSelected}
            aria-label={countLabel(label(option), option.count)}
            onClick={() => onSelect(isSelected ? undefined : option.value)}
          >
            {label(option)}
            <Count value={option.count} selected={isSelected} />
          </Chip>
        );
      })}
    </div>
  );
}

/** Чипы множественного выбора (размеры, стили, магазины). */
function MultiChoice({
  options,
  selected,
  onToggle,
  mono = false,
  showCount = true,
}: {
  options: readonly FacetOption[];
  selected: readonly string[] | undefined;
  onToggle: (value: string) => void;
  mono?: boolean;
  showCount?: boolean;
}) {
  return (
    <div className="flex flex-wrap gap-2">
      {options.map((option) => {
        const isSelected = selected?.includes(option.value) ?? false;
        return (
          <Chip
            key={option.value}
            mono={mono}
            selected={isSelected}
            disabled={option.count === 0 && !isSelected}
            aria-label={showCount ? countLabel(option.label, option.count) : undefined}
            onClick={() => onToggle(option.value)}
          >
            {option.label}
            {showCount && <Count value={option.count} selected={isSelected} />}
          </Chip>
        );
      })}
    </div>
  );
}

/** Цвета-свотчи: круг 32px в зоне нажатия 44px, название — во всплывающей подсказке и для скринридера. */
function ColorChoice({
  options,
  selected,
  onToggle,
}: {
  options: readonly FacetOption[];
  selected: readonly string[] | undefined;
  onToggle: (value: string) => void;
}) {
  return (
    <div className="flex flex-wrap gap-1">
      {options.map((option) => {
        const isSelected = selected?.includes(option.value) ?? false;
        const hex = option.hex ?? "";
        const light = hex !== "" && isLightColor(hex);
        return (
          <button
            key={option.value}
            type="button"
            aria-pressed={isSelected}
            aria-label={countLabel(option.label, option.count)}
            title={option.label}
            disabled={option.count === 0 && !isSelected}
            onClick={() => onToggle(option.value)}
            className={cn(
              "flex size-11 items-center justify-center rounded-full border-2 transition-colors",
              isSelected ? "border-brand" : "border-transparent hover:border-line-strong",
              "disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:border-transparent",
            )}
          >
            <span
              aria-hidden
              className={cn(
                "flex size-8 items-center justify-center rounded-full",
                light && "border border-line-strong",
              )}
              style={{ backgroundColor: hex }}
            >
              {isSelected && (
                <Check
                  className={cn("size-4", light ? "text-ink" : "text-on-brand")}
                  strokeWidth={3}
                />
              )}
            </span>
          </button>
        );
      })}
    </div>
  );
}

/**
 * Панель фильтров каталога (контролируемая): состояние хранит родитель. Боковая панель
 * связывает его с адресом страницы, мобильная шторка держит черновик до кнопки «Показать».
 * У каждого значения число вещей, которые останутся при его выборе; нулевые неактивны.
 */
export function FilterPanel({
  value,
  onChange,
  facets,
  priceRanges,
  cities,
  defaultCity,
  hideStores = false,
  priceMode = "commit",
  idPrefix,
  className,
}: FilterPanelProps) {
  const patch = (next: Partial<FilterValue>) => onChange({ ...value, ...next });
  const multipleSystems = facets.sizes.length > 1;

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

        {facets.genders.length > 0 && (
          <Group legend={t.genderGroup}>
            <SingleChoice
              options={facets.genders}
              selected={value.gender}
              label={(option) => t.genders[option.value as keyof typeof t.genders] ?? option.label}
              onSelect={(gender) => patch({ gender: gender as FilterValue["gender"] })}
            />
          </Group>
        )}

        {facets.categories.length > 0 && (
          <Group legend={t.categoryGroup}>
            <SingleChoice
              options={facets.categories}
              selected={value.category}
              label={(option) => option.label}
              onSelect={(category) => patch({ category })}
            />
          </Group>
        )}

        {facets.sizes.length > 0 && (
          <Group legend={t.sizeGroup}>
            <div className="flex flex-col gap-4">
              {facets.sizes.map((group) => (
                <div key={group.system}>
                  {multipleSystems && (
                    <p className="mb-2 text-xs text-muted">{t.sizeSystems[group.system]}</p>
                  )}
                  <MultiChoice
                    mono
                    showCount={false}
                    options={group.options}
                    selected={value.sizes}
                    onToggle={(size) => patch({ sizes: toggle(value.sizes, size) })}
                  />
                </div>
              ))}
            </div>
          </Group>
        )}

        <Group legend={t.priceGroup}>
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
          {priceRanges.length > 0 && (
            <div className="mt-3 flex flex-wrap gap-2">
              {priceRanges.map((range) => {
                const isSelected = value.priceMin === range.min && value.priceMax === range.max;
                return (
                  <Chip
                    key={range.label}
                    selected={isSelected}
                    disabled={range.count === 0 && !isSelected}
                    aria-label={countLabel(range.label, range.count)}
                    onClick={() =>
                      patch(
                        isSelected
                          ? { priceMin: undefined, priceMax: undefined }
                          : { priceMin: range.min, priceMax: range.max },
                      )
                    }
                  >
                    {range.label}
                    <Count value={range.count} selected={isSelected} />
                  </Chip>
                );
              })}
            </div>
          )}
        </Group>

        {facets.colors.length > 0 && (
          <Group legend={t.colorGroup}>
            <ColorChoice
              options={facets.colors}
              selected={value.colors}
              onToggle={(color) => patch({ colors: toggle(value.colors, color) })}
            />
          </Group>
        )}

        {facets.styles.length > 0 && (
          <Group legend={t.styleGroup}>
            <MultiChoice
              options={facets.styles}
              selected={value.styles}
              onToggle={(style) => patch({ styles: toggle(value.styles, style) })}
            />
          </Group>
        )}

        {!hideStores && facets.stores.length > 1 && (
          <Group legend={t.storeGroup}>
            <MultiChoice
              options={facets.stores}
              selected={value.stores}
              onToggle={(store) => patch({ stores: toggle(value.stores, store) })}
            />
          </Group>
        )}

        <Group legend={t.flagsGroup}>
          <div className="flex flex-col">
            <Checkbox
              label={<FlagLabel text={t.onlyDiscounted} count={facets.flags.sale} />}
              checked={value.onlyDiscounted ?? false}
              disabled={facets.flags.sale === 0 && !value.onlyDiscounted}
              onChange={(event) => patch({ onlyDiscounted: event.target.checked || undefined })}
            />
            <Checkbox
              label={<FlagLabel text={t.onlyLastSize} count={facets.flags.last} />}
              checked={value.onlyLastSize ?? false}
              disabled={facets.flags.last === 0 && !value.onlyLastSize}
              onChange={(event) => patch({ onlyLastSize: event.target.checked || undefined })}
            />
            <Checkbox
              label={<FlagLabel text={t.onlyNew} count={facets.flags.new} />}
              checked={value.onlyNew ?? false}
              disabled={facets.flags.new === 0 && !value.onlyNew}
              onChange={(event) => patch({ onlyNew: event.target.checked || undefined })}
            />
          </div>
        </Group>
      </div>
    </div>
  );
}

function FlagLabel({ text, count }: { text: string; count: number }) {
  return (
    <span className="inline-flex items-baseline gap-2">
      {text}
      <span className="text-xs text-muted figures">
        <span className="sr-only">, </span>
        {count}
      </span>
    </span>
  );
}
