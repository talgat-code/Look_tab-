import { IBM_Plex_Mono, Onest, Unbounded } from "next/font/google";

/**
 * Все три гарнитуры проверены на кириллицу и знак тенге ₸ (U+20B8): глифы найдены
 * в самих файлах шрифтов, а не только в unicode-range. ₸ лежит в subset `latin-ext`,
 * поэтому он обязателен в каждом шрифте, где выводятся цены.
 *
 * next/font читает опции статически: массивы и значения должны быть литералами,
 * вынести `subsets` в общую константу нельзя.
 */

/** Заголовки: широкий геометрический гротеск. Только крупные размеры. */
export const fontDisplay = Unbounded({
  subsets: ["latin", "latin-ext", "cyrillic"],
  variable: "--font-unbounded",
  display: "swap",
});

/** Основной текст интерфейса. */
export const fontSans = Onest({
  subsets: ["latin", "latin-ext", "cyrillic"],
  variable: "--font-onest",
  display: "swap",
});

/** Цены, размеры, даты, служебные метки. */
export const fontMono = IBM_Plex_Mono({
  subsets: ["latin", "latin-ext", "cyrillic"],
  weight: ["400", "500"],
  variable: "--font-plex-mono",
  display: "swap",
});

export const fontVariables = [fontDisplay.variable, fontSans.variable, fontMono.variable].join(" ");
