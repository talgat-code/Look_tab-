"use client";

import { ChevronDown } from "lucide-react";
import { useRouter } from "next/navigation";
import { useId, useState, type FormEvent } from "react";
import { routes } from "@/config/navigation";
import { ru } from "@/content/ru";
import { formatNumber } from "@/lib/format-price";
import { toSearchParams } from "@/lib/url-state";
import type { City } from "@/types";
import { Button } from "../ui/Button";

const t = ru.landing.hero;

interface HeroSearchProps {
  sizes: readonly string[];
  cities: readonly City[];
  defaultCity: string;
}

const label = "label-mono mb-1 block text-muted";
/** Поля без собственной рамки: рамку и разделители рисует общая полоса. */
const bareControl =
  "h-12 w-full bg-transparent text-lg text-ink placeholder:text-muted focus-visible:outline-offset-0";

/**
 * Поиск на главной: «что ищешь» + размер + бюджет + город. Собирает адрес каталога из
 * тех же параметров, что понимает lib/url-state. Без JavaScript форма уходит обычным GET.
 */
export function HeroSearch({ sizes, cities, defaultCity }: HeroSearchProps) {
  const router = useRouter();
  const ids = useId();
  const [budget, setBudget] = useState("");

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const text = String(form.get("q") ?? "").trim();
    const size = String(form.get("size") ?? "");
    const digits = budget.replace(/\D/g, "");
    const query = toSearchParams({
      text: text || undefined,
      sizes: size ? [size] : undefined,
      priceMax: digits ? Number(digits) : undefined,
    });
    const qs = query.toString();
    router.push(qs ? `${routes.catalog}?${qs}` : routes.catalog);
  }

  return (
    <form
      action={routes.catalog}
      method="get"
      onSubmit={submit}
      role="search"
      aria-label={t.searchLegend}
      className="grid border border-ink bg-paper md:grid-cols-[minmax(0,2.2fr)_minmax(0,1fr)_minmax(0,1fr)_minmax(0,1fr)_auto]"
    >
      <div className="border-b border-line px-4 py-3 md:border-r md:border-b-0">
        <label htmlFor={`${ids}-q`} className={label}>
          {t.query}
        </label>
        <input
          id={`${ids}-q`}
          name="q"
          type="search"
          autoComplete="off"
          placeholder={t.queryPlaceholder}
          className={bareControl}
        />
      </div>

      <div className="border-b border-line px-4 py-3 md:border-r md:border-b-0">
        <label htmlFor={`${ids}-size`} className={label}>
          {t.size}
        </label>
        <div className="relative">
          <select
            id={`${ids}-size`}
            name="size"
            defaultValue=""
            className={`${bareControl} cursor-pointer appearance-none pr-8 figures`}
          >
            <option value="">{t.sizeAny}</option>
            {sizes.map((size) => (
              <option key={size} value={size}>
                {size}
              </option>
            ))}
          </select>
          <ChevronDown
            className="pointer-events-none absolute top-1/2 right-0 size-4 -translate-y-1/2"
            aria-hidden
          />
        </div>
      </div>

      <div className="border-b border-line px-4 py-3 md:border-r md:border-b-0">
        <label htmlFor={`${ids}-budget`} className={label}>
          {t.budget}
        </label>
        <input
          id={`${ids}-budget`}
          name="priceMax"
          type="text"
          inputMode="numeric"
          autoComplete="off"
          placeholder={t.budgetPlaceholder}
          value={budget}
          onChange={(event) => {
            const digits = event.target.value.replace(/\D/g, "").slice(0, 8);
            setBudget(digits ? formatNumber(Number(digits)) : "");
          }}
          className={`${bareControl} figures`}
        />
      </div>

      <div className="border-b border-line px-4 py-3 md:border-r md:border-b-0">
        <label htmlFor={`${ids}-city`} className={label}>
          {t.city}
        </label>
        <div className="relative">
          <select
            id={`${ids}-city`}
            name="city"
            defaultValue={defaultCity}
            className={`${bareControl} cursor-pointer appearance-none pr-8`}
          >
            {cities.map((city) => (
              <option key={city.slug} value={city.slug} disabled={!city.available}>
                {city.available ? city.name : `${city.name} (${ru.common.soon})`}
              </option>
            ))}
          </select>
          <ChevronDown
            className="pointer-events-none absolute top-1/2 right-0 size-4 -translate-y-1/2"
            aria-hidden
          />
        </div>
      </div>

      <Button type="submit" size="lg" className="h-16 rounded-none border-0 px-10 md:h-auto">
        {t.submit}
      </Button>
    </form>
  );
}
