"use client";

import type { ProductQuery, ProductSort } from "@/types";
import { ru } from "@/content/ru";
import { cn } from "@/lib/cn";
import { TENGE_SIGN } from "@/lib/format-price";
import { Button } from "../ui/Button";
import { Chip } from "../ui/Chip";
import { Input } from "../ui/Input";
import { Select } from "../ui/Select";

export type FilterValue = Pick<
  ProductQuery,
  "styles" | "sizes" | "priceMin" | "priceMax" | "onlyDiscounted" | "onlyLastSize" | "sort"
>;

interface FilterBarProps {
  value: FilterValue;
  onChange: (next: FilterValue) => void;
  styleOptions: readonly { slug: string; title: string }[];
  sizeOptions: readonly string[];
  resultCount?: number;
  className?: string;
}

const toggle = (list: readonly string[] | undefined, item: string): string[] => {
  const current = list ?? [];
  return current.includes(item) ? current.filter((x) => x !== item) : [...current, item];
};

const parsePrice = (raw: string): number | undefined => {
  if (raw.trim() === "") return undefined;
  const parsed = Number(raw);
  return Number.isFinite(parsed) && parsed >= 0 ? Math.round(parsed) : undefined;
};

const isEmpty = (value: FilterValue) =>
  !value.styles?.length &&
  !value.sizes?.length &&
  value.priceMin === undefined &&
  value.priceMax === undefined &&
  !value.onlyDiscounted &&
  !value.onlyLastSize;

/**
 * Панель фильтров каталога (контролируемая). Состояние хранит родитель: страница
 * каталога свяжет его с URL через lib/url-state. Здесь только отображение и события.
 */
export function FilterBar({
  value,
  onChange,
  styleOptions,
  sizeOptions,
  resultCount,
  className,
}: FilterBarProps) {
  const patch = (next: Partial<FilterValue>) => onChange({ ...value, ...next });

  return (
    <div className={cn("flex flex-col gap-6 border-y border-line py-6", className)}>
      <div>
        <p className="mb-2 label-mono text-muted">{ru.filters.styles}</p>
        <div className="-mx-gutter flex gap-2 overflow-x-auto px-gutter pb-1 md:mx-0 md:flex-wrap md:overflow-visible md:px-0">
          {styleOptions.map((style) => (
            <Chip
              key={style.slug}
              selected={value.styles?.includes(style.slug)}
              onClick={() => patch({ styles: toggle(value.styles, style.slug) })}
            >
              {style.title}
            </Chip>
          ))}
        </div>
      </div>

      <div>
        <p className="mb-2 label-mono text-muted">{ru.filters.sizes}</p>
        <div className="flex flex-wrap gap-2">
          {sizeOptions.map((size) => (
            <Chip
              key={size}
              mono
              selected={value.sizes?.includes(size)}
              onClick={() => patch({ sizes: toggle(value.sizes, size) })}
            >
              {size}
            </Chip>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3 md:grid-cols-4 md:gap-6">
        <Input
          label={`${ru.filters.priceFrom}, ${TENGE_SIGN}`}
          type="number"
          inputMode="numeric"
          min={0}
          step={500}
          className="figures"
          value={value.priceMin ?? ""}
          onChange={(event) => patch({ priceMin: parsePrice(event.target.value) })}
        />
        <Input
          label={`${ru.filters.priceTo}, ${TENGE_SIGN}`}
          type="number"
          inputMode="numeric"
          min={0}
          step={500}
          className="figures"
          value={value.priceMax ?? ""}
          onChange={(event) => patch({ priceMax: parsePrice(event.target.value) })}
        />
        <Select
          label={ru.filters.sort}
          wrapperClassName="col-span-2"
          value={value.sort ?? "newest"}
          onChange={(event) => patch({ sort: event.target.value as ProductSort })}
        >
          <option value="newest">{ru.filters.sortNewest}</option>
          <option value="price_asc">{ru.filters.sortPriceAsc}</option>
          <option value="price_desc">{ru.filters.sortPriceDesc}</option>
        </Select>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <Chip
          selected={value.onlyDiscounted}
          onClick={() => patch({ onlyDiscounted: !value.onlyDiscounted })}
        >
          {ru.filters.onlyDiscounted}
        </Chip>
        <Chip
          selected={value.onlyLastSize}
          onClick={() => patch({ onlyLastSize: !value.onlyLastSize })}
        >
          {ru.filters.onlyLastSize}
        </Chip>
        <span className="flex-1" />
        {resultCount !== undefined && (
          <p className="figures text-sm text-muted" role="status">
            {ru.filters.resultsCount(resultCount)}
          </p>
        )}
        <Button variant="ghost" size="sm" disabled={isEmpty(value)} onClick={() => onChange({})}>
          {ru.filters.reset}
        </Button>
      </div>
    </div>
  );
}
