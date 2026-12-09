"use client";

import { Pencil, Ruler } from "lucide-react";
import { useRouter, useSearchParams } from "next/navigation";
import { useState, useTransition } from "react";
import { Button } from "@/components/ui/Button";
import { Chip } from "@/components/ui/Chip";
import { Dialog, DialogContent } from "@/components/ui/Dialog";
import { ru } from "@/content/ru";
import { SIZE_SYSTEMS, SIZE_SYSTEM_ORDER, sameSize, sortSizes } from "@/lib/sizes";
import { parseProductQuery } from "@/lib/url-state";
import type { ProductQuery } from "@/types";
import { catalogHref } from "./active-filters";
import { useMySize } from "./use-my-size";

const t = ru.catalogPage;

/** Бюджет быстрого чипа «До 20 000 ₸». */
export const QUICK_BUDGET = 20_000;

const sameSet = (a: readonly string[] = [], b: readonly string[] = []) =>
  a.length === b.length && a.every((x) => b.some((y) => sameSize(x, y)));

/**
 * Быстрые фильтры над выдачей: «Мой размер», «Со скидкой», «До 20 000 ₸», «Новинки».
 * Каждый чип включает и выключает своё условие, не трогая остальные.
 * «Мой размер» хранится только в браузере; первый раз открывается выбор размеров.
 */
export function QuickFilters({ basePath }: { basePath?: string }) {
  const router = useRouter();
  const query = parseProductQuery(useSearchParams());
  const { sizes: mySizes, save } = useMySize();
  const [, startTransition] = useTransition();
  const [dialogOpen, setDialogOpen] = useState(false);
  const [draft, setDraft] = useState<string[]>([]);

  const go = (next: ProductQuery) =>
    startTransition(() => router.push(catalogHref(next, basePath), { scroll: false }));

  const mySizeOn = mySizes.length > 0 && sameSet(query.sizes, mySizes);
  const saleOn = query.onlyDiscounted === true;
  const budgetOn = query.priceMax === QUICK_BUDGET && query.priceMin === undefined;
  const newOn = query.onlyNew === true;

  const openDialog = () => {
    setDraft([...mySizes]);
    setDialogOpen(true);
  };

  return (
    <div className="scrollbar-none flex items-center gap-2 overflow-x-auto max-lg:-mx-gutter max-lg:px-gutter">
      <div role="group" aria-label={t.quick.label} className="flex shrink-0 gap-2">
        <Chip
          selected={mySizeOn}
          onClick={() => {
            if (mySizes.length === 0) openDialog();
            else go({ ...query, sizes: mySizeOn ? undefined : [...mySizes] });
          }}
        >
          <Ruler className="size-4" aria-hidden />
          {mySizes.length > 0 ? t.quick.mySizeOn(mySizes.join(", ")) : t.quick.mySize}
        </Chip>
        {mySizes.length > 0 && (
          <button
            type="button"
            onClick={openDialog}
            aria-label={t.mySize.edit}
            title={t.mySize.edit}
            className="-ml-1 inline-flex size-11 shrink-0 items-center justify-center rounded-full text-muted transition-colors hover:text-ink"
          >
            <Pencil className="size-4" aria-hidden />
          </button>
        )}
        <Chip
          selected={saleOn}
          onClick={() => go({ ...query, onlyDiscounted: saleOn ? undefined : true })}
        >
          {t.quick.sale}
        </Chip>
        <Chip
          selected={budgetOn}
          onClick={() =>
            go({
              ...query,
              priceMin: undefined,
              priceMax: budgetOn ? undefined : QUICK_BUDGET,
            })
          }
        >
          {t.quick.budget}
        </Chip>
        <Chip selected={newOn} onClick={() => go({ ...query, onlyNew: newOn ? undefined : true })}>
          {t.quick.isNew}
        </Chip>
      </div>

      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent title={t.mySize.title} description={t.mySize.text}>
          <div className="flex flex-col gap-5">
            {SIZE_SYSTEM_ORDER.map((system) => (
              <fieldset key={system}>
                <legend className="mb-2 text-sm font-semibold">{t.sizeSystems[system]}</legend>
                <div className="flex flex-wrap gap-2">
                  {SIZE_SYSTEMS[system].map((size) => {
                    const selected = draft.includes(size);
                    return (
                      <Chip
                        key={size}
                        mono
                        selected={selected}
                        onClick={() =>
                          setDraft((current) =>
                            selected ? current.filter((s) => s !== size) : [...current, size],
                          )
                        }
                      >
                        {size}
                      </Chip>
                    );
                  })}
                </div>
              </fieldset>
            ))}
          </div>
          <div className="mt-6 flex flex-col gap-2 sm:flex-row-reverse">
            <Button
              className="flex-1"
              disabled={draft.length === 0}
              onClick={() => {
                const sizes = sortSizes(draft);
                save(sizes);
                setDialogOpen(false);
                go({ ...query, sizes });
              }}
            >
              {t.mySize.save}
            </Button>
            {mySizes.length > 0 && (
              <Button
                variant="ghost"
                onClick={() => {
                  save([]);
                  setDialogOpen(false);
                  if (mySizeOn) go({ ...query, sizes: undefined });
                }}
              >
                {t.mySize.clear}
              </Button>
            )}
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
