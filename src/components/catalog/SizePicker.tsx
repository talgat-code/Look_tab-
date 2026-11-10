"use client";

import { useId, useState } from "react";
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
  className,
}: SizePickerProps) {
  const groupId = useId();
  const [internal, setInternal] = useState(defaultValue);
  const selected = value ?? internal;

  return (
    <fieldset className={cn("min-w-0", className)}>
      <legend className="mb-2 label-mono text-muted">{legend}</legend>
      <div className="flex flex-wrap gap-2">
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
                  "inline-flex h-11 min-w-11 cursor-pointer items-center justify-center rounded-sm border border-line-strong px-3 figures text-sm transition-colors select-none",
                  "peer-checked:border-ink peer-checked:bg-ink peer-checked:text-paper hover:border-ink",
                  "peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-ink",
                  "peer-disabled:cursor-not-allowed peer-disabled:border-line peer-disabled:text-muted peer-disabled:line-through peer-disabled:hover:border-line",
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
