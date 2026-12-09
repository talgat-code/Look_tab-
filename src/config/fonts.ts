import { Onest } from "next/font/google";

/**
 * Один гротеск на весь интерфейс: Onest (вариативный, 400–700). Кириллица и знак тенге ₸
 * (U+20B8) проверены в самом файле шрифта; ₸ лежит в subset `latin-ext`, поэтому он обязателен.
 *
 * next/font читает опции статически: массивы и значения должны быть литералами.
 */
export const fontSans = Onest({
  subsets: ["latin", "latin-ext", "cyrillic"],
  variable: "--font-onest",
  display: "swap",
});

export const fontVariables = fontSans.variable;
