import type { City } from "@/types";

/** Публичный адрес сайта. Задаётся в .env (NEXT_PUBLIC_SITE_URL), по умолчанию — локальный. */
const url = (process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000").replace(/\/$/, "");

export const siteConfig = {
  name: "LookTap",
  url,
  /** BCP 47 для lang и Intl. */
  language: "ru",
  /** Формат Open Graph. */
  ogLocale: "ru_KZ",
  currency: "KZT",
  /** Совпадает с --color-paper. */
  themeColor: "#f3efe8",
  defaultCity: "almaty",
} as const;

/** Города запуска. Новый город = новая строка здесь + магазины с таким city. */
export const cities: readonly City[] = [{ slug: "almaty", name: "Алматы" }];

export function getCity(slug: string): City | undefined {
  return cities.find((city) => city.slug === slug);
}

export const isDev = process.env.NODE_ENV !== "production";
