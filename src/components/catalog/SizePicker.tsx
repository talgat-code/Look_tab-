"use client";

import { useId, useState, type ReactNode } from "react";
import { ru } from "@/content/ru";
import { cn } from "@/lib/cn";

export interface SizeOption {
  size: string;
  inStock: boolean;
}

interface SizePickerProps {
  sizes: readonly SizeOption[];
  value?: string;
  defaultValue?: string;
  onValueChange?: (size: string) => void;
  /** Имя группы радио-кнопок (нужно для отправки формы). */
  name?: string;
  legend?: string;
  /** Справа от заголовка группы, например «Таблица размеров». */
  aside?: ReactNode;
  className?: string;
}

/**
 * Выбор размера на карточке товара. Построен на нативных radio: стрелки, Tab и
 * озвучка работают из коробки. Распроданные размеры отключены и зачёркнуты.
 */
export function SizePicker({
  sizes,
  value,
  defaultValue,
  onValueChange,
  name,
  legend = ru.sizePicker.legend,
  aside,
  className,
}: SizePickerProps) {
  const groupId = useId();
  const [internal, setInternal] = useState(defaultValue);
  const selected = value ?? internal;

  return (
    <fieldset className={cn("min-w-0", className)}>
      <legend className="sr-only">{legend}</legend>
      <div className="mb-2 flex min-h-11 items-center justify-between gap-4">
        <span aria-hidden className="text-base font-semibold">
          {legend}
        </span>
        {aside}
      </div>
      <div className="grid grid-cols-5 gap-2">
        {sizes.map((option) => {
          const id = `${groupId}-${option.size}`;
          return (
            <div key={option.size} className="relative">
              <input
                id={id}
                type="radio"
                name={name ?? groupId}
                value={option.size}
                checked={selected === option.size}
                disabled={!option.inStock}
                onChange={() => {
                  setInternal(option.size);
                  onValueChange?.(option.size);
                }}
                className="peer sr-only"
              />
              <label
                htmlFor={id}
                className={cn(
                  "flex h-12 w-full cursor-pointer items-center justify-center rounded-md border border-line-strong bg-surface px-2 text-sm font-semibold figures transition-colors select-none",
                  "peer-checked:border-brand peer-checked:bg-brand peer-checked:text-on-brand hover:border-ink",
                  "peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-ink",
                  "peer-disabled:cursor-not-allowed peer-disabled:border-line peer-disabled:bg-paper-deep peer-disabled:text-muted peer-disabled:line-through peer-disabled:hover:border-line",
                )}
              >
                {option.size}
                {!option.inStock && <span className="sr-only"> — {ru.sizePicker.soldOut}</span>}
              </label>
            </div>
          );
        })}
      </div>
    </fieldset>
  );
}
