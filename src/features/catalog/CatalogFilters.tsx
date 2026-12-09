"use client";

import * as DialogPrimitive from "@radix-ui/react-dialog";
import { SlidersHorizontal } from "lucide-react";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useOptimistic, useState, useTransition } from "react";
import { FilterPanel, type FilterValue } from "@/components/catalog/FilterPanel";
import { Button } from "@/components/ui/Button";
import { DialogCloseButton, DialogOverlay, DialogPortal } from "@/components/ui/Dialog";
import { Select } from "@/components/ui/Select";
import { ru } from "@/content/ru";
import { plural } from "@/lib/plural";
import { parseProductQuery, toSearchParams } from "@/lib/url-state";
import type { CatalogFacets, City, ProductQuery, ProductSort } from "@/types";
import { catalogHref, countPanelFilters } from "./active-filters";
import { priceRangeOptions } from "./price-ranges";

const t = ru.catalogPage;

export interface FilterOptions {
  /** Счётчики фильтров для текущего адреса (сервер). */
  facets: CatalogFacets;
  cities: readonly City[];
  defaultCity: string;
  /** Страница, адрес которой меняют фильтры: каталог или страница магазина. */
  basePath?: string;
  /**
   * Условия, которые страница добавляет сама и которых нет в адресе (магазин на странице
   * магазина). Нужны только для подсчёта в шторке.
   */
  fixed?: ProductQuery;
  /** Скрыть выбор магазина (страница одного магазина). */
  hideStores?: boolean;
}

const PANEL_KEYS = [
  "city",
  "gender",
  "category",
  "styles",
  "sizes",
  "colors",
  "stores",
  "priceMin",
  "priceMax",
  "onlyDiscounted",
  "onlyLastSize",
  "onlyNew",
] as const satisfies readonly (keyof ProductQuery)[];

function panelProps({ facets, cities, defaultCity, hideStores }: FilterOptions) {
  return {
    facets,
    cities,
    defaultCity,
    hideStores,
    priceRanges: priceRangeOptions(facets.priceRanges),
  };
}

/** Условия из адреса страницы. Единственный источник истины для каталога. */
function useUrlQuery(): ProductQuery {
  return parseProductQuery(useSearchParams());
}

const panelValue = (query: ProductQuery): FilterValue =>
  Object.fromEntries(
    PANEL_KEYS.flatMap((key) => (query[key] !== undefined ? [[key, query[key]]] : [])),
  );

const withoutPanel = (query: ProductQuery): ProductQuery => {
  const copy = { ...query };
  for (const key of PANEL_KEYS) delete copy[key];
  return copy;
};

/** Боковая панель (десктоп): каждое изменение сразу меняет адрес, результаты обновляет сервер. */
export function CatalogSidebar(options: FilterOptions) {
  const basePath = options.basePath;
  const router = useRouter();
  const query = useUrlQuery();
  const [pending, startTransition] = useTransition();
  // Фильтр переключается сразу, не дожидаясь ответа сервера; когда адрес обновится,
  // optimistic-значение заменяется настоящим.
  const [shown, setShown] = useOptimistic(panelValue(query));

  const apply = (next: FilterValue) =>
    startTransition(() => {
      setShown(next);
      router.push(catalogHref({ ...withoutPanel(query), ...next }, basePath), { scroll: false });
    });

  return (
    <aside aria-label={t.filtersTitle} aria-busy={pending} className="lg:sticky lg:top-24">
      <div className="mb-4 flex items-center justify-between border-b border-line pb-2">
        <h2 className="eyebrow">{t.filtersTitle}</h2>
        <Button
          variant="ghost"
          size="sm"
          disabled={countPanelFilters(shown) === 0}
          onClick={() => apply({})}
        >
          {t.filtersReset}
        </Button>
      </div>
      <FilterPanel
        {...panelProps(options)}
        idPrefix="side"
        value={shown}
        onChange={apply}
        priceMode="commit"
      />
    </aside>
  );
}

/** Сортировка. Меняет адрес и возвращает на первую страницу. */
export function SortSelect({ basePath }: { basePath?: string }) {
  const router = useRouter();
  const query = useUrlQuery();
  const [, startTransition] = useTransition();
  const [sort, setSort] = useOptimistic<ProductSort>(query.sort ?? "newest");

  return (
    <Select
      label={t.sortLabel}
      hideLabel
      wrapperClassName="w-full sm:w-64"
      value={sort}
      onChange={(event) => {
        const next = event.target.value as ProductSort;
        startTransition(() => {
          setSort(next);
          router.push(
            catalogHref({ ...query, sort: next === "newest" ? undefined : next }, basePath),
            { scroll: false },
          );
        });
      }}
    >
      {(Object.keys(t.sortOptions) as ProductSort[]).map((key) => (
        <option key={key} value={key}>
          {t.sortOptions[key]}
        </option>
      ))}
    </Select>
  );
}

/**
 * Мобильные фильтры: кнопка открывает шторку на весь экран. Выбор копится в черновике,
 * счётчик «Показать N вещей» обновляется по мере выбора (запрос к /api/catalog/count),
 * адрес меняется только по кнопке.
 */
export function CatalogFilterSheet(options: FilterOptions) {
  const router = useRouter();
  const query = useUrlQuery();
  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState<FilterValue>({});
  const [counted, setCounted] = useState<{
    key: string;
    total: number;
    facets: CatalogFacets;
  } | null>(null);

  const countKey = toSearchParams({
    ...withoutPanel(query),
    ...draft,
    ...options.fixed,
    page: undefined,
  }).toString();

  useEffect(() => {
    if (!open) return;
    const controller = new AbortController();
    const timer = setTimeout(async () => {
      try {
        const response = await fetch(`/api/catalog/count?${countKey}`, {
          signal: controller.signal,
        });
        if (!response.ok) return;
        const body = (await response.json()) as { total: number; facets: CatalogFacets };
        setCounted({ key: countKey, total: body.total, facets: body.facets });
      } catch {
        // Запрос отменён или сети нет: кнопка остаётся без числа, адрес всё равно применится.
      }
    }, 200);
    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [open, countKey]);

  const total = counted?.key === countKey ? counted.total : null;
  // Счётчики черновика: последние полученные (даже если чуть устарели), иначе — для адреса.
  const draftFacets = counted?.facets ?? options.facets;
  const activeCount = countPanelFilters(query);

  const applyLabel =
    total === null
      ? t.filtersApplyBusy
      : total === 0
        ? t.filtersApplyEmpty
        : t.filtersApply(total, plural(total, t.itemForms));

  return (
    <DialogPrimitive.Root
      open={open}
      onOpenChange={(next) => {
        if (next) setDraft(panelValue(query));
        setOpen(next);
      }}
    >
      <DialogPrimitive.Trigger asChild>
        <Button
          variant="secondary"
          className="w-full"
          aria-label={t.filtersOpenLabel(activeCount)}
          iconStart={<SlidersHorizontal className="size-4" aria-hidden />}
        >
          {t.filtersButton}
          {activeCount > 0 && (
            <span
              aria-hidden
              className="inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-brand px-1.5 text-xs font-semibold text-on-brand figures"
            >
              {activeCount}
            </span>
          )}
        </Button>
      </DialogPrimitive.Trigger>

      <DialogPortal>
        <DialogOverlay />
        <DialogPrimitive.Content
          aria-describedby={undefined}
          className="fixed inset-0 z-50 flex animate-sheet-in flex-col bg-paper"
        >
          <div className="flex h-16 shrink-0 items-center justify-between border-b border-line px-gutter">
            <DialogPrimitive.Title className="font-display text-xl font-bold tracking-tight">
              {t.filtersTitle}
            </DialogPrimitive.Title>
            <DialogCloseButton className="-mr-3" />
          </div>

          <div className="flex-1 overflow-y-auto px-gutter py-6">
            <FilterPanel
              {...panelProps({ ...options, facets: draftFacets })}
              idPrefix="sheet"
              value={draft}
              onChange={setDraft}
              priceMode="change"
            />
          </div>

          <div
            role="status"
            aria-live="polite"
            className="flex shrink-0 items-center gap-3 border-t border-line px-gutter py-3"
          >
            <Button
              variant="ghost"
              disabled={countPanelFilters(draft) === 0}
              onClick={() => setDraft({})}
            >
              {t.filtersReset}
            </Button>
            <Button
              className="flex-1"
              onClick={() => {
                router.push(catalogHref({ ...withoutPanel(query), ...draft }, options.basePath), {
                  scroll: false,
                });
                setOpen(false);
              }}
            >
              {applyLabel}
            </Button>
          </div>
        </DialogPrimitive.Content>
      </DialogPortal>
    </DialogPrimitive.Root>
  );
}
