import { clsx, type ClassValue } from "clsx";
import { extendTailwindMerge } from "tailwind-merge";

/**
 * Кастомные размеры текста из @theme (globals.css) нужно объявить явно,
 * иначе tailwind-merge примет `text-display-xl` за цвет и выбросит его рядом с `text-ink`.
 */
const twMerge = extendTailwindMerge({
  extend: {
    classGroups: {
      "font-size": [{ text: ["label", "display-md", "display-lg", "display-xl"] }],
    },
  },
});

export function cn(...inputs: ClassValue[]): string {
  return twMerge(clsx(inputs));
}
