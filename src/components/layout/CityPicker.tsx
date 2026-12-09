"use client";

import * as DialogPrimitive from "@radix-ui/react-dialog";
import { Check, ChevronDown, MapPin } from "lucide-react";
import { ru } from "@/content/ru";
import { cn } from "@/lib/cn";
import type { City } from "@/types";
import { DialogContent } from "../ui/Dialog";

interface CityPickerProps {
  cities: readonly City[];
  current: City;
  className?: string;
}

/** «Алматы ⌄»: пока работает один город, остальные показаны честно — «скоро». */
export function CityPicker({ cities, current, className }: CityPickerProps) {
  return (
    <DialogPrimitive.Root>
      <DialogPrimitive.Trigger
        aria-label={ru.cityPicker.open(current.name)}
        className={cn(
          "-mr-2 inline-flex h-11 items-center gap-1 rounded-full px-2 text-sm font-semibold text-brand transition-colors hover:bg-brand-soft",
          className,
        )}
      >
        <MapPin className="size-4" aria-hidden />
        {current.name}
        <ChevronDown className="size-4" aria-hidden />
      </DialogPrimitive.Trigger>
      <DialogContent title={ru.cityPicker.title}>
        <ul className="flex flex-col gap-2">
          {cities.map((city) => {
            const selected = city.slug === current.slug;
            return (
              <li key={city.slug}>
                <DialogPrimitive.Close
                  disabled={!city.available}
                  aria-current={selected ? "true" : undefined}
                  className={cn(
                    "flex min-h-12 w-full items-center justify-between rounded-md border px-4 text-left text-base transition-colors",
                    selected
                      ? "border-brand bg-brand-soft font-semibold text-brand"
                      : "border-line hover:border-ink",
                    "disabled:cursor-not-allowed disabled:bg-paper-deep disabled:text-muted disabled:hover:border-line",
                  )}
                >
                  {city.name}
                  {selected ? (
                    <>
                      <Check className="size-5" aria-hidden />
                      <span className="sr-only">{ru.cityPicker.current}</span>
                    </>
                  ) : (
                    !city.available && <span className="text-sm">{ru.cityPicker.soon}</span>
                  )}
                </DialogPrimitive.Close>
              </li>
            );
          })}
        </ul>
      </DialogContent>
    </DialogPrimitive.Root>
  );
}
