import type { City } from "@/types";

/** Публичный адрес сайта. Задаётся в .env (NEXT_PUBLIC_SITE_URL), по умолчанию — локальный. */
const url = (process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000").replace(/\/$/, "");

export const siteConfig = {
  name: "LookTab",
  url,
  /** BCP 47 для lang и Intl. */
  language: "ru",
  /** Формат Open Graph. */
  ogLocale: "ru_KZ",
  currency: "KZT",
  /** Совпадает с --color-paper. */
  themeColor: "#f7f4ee",
  /** Зелёный с логотипа (public/brand). */
  brandColor: "#165636",
  defaultCity: "almaty",
} as const;

/**
 * Пока данные берутся из моков, сайт обязан об этом говорить: пометка «Демо-данные» в подвале
 * и на карточках. Выключается только явным NEXT_PUBLIC_DEMO_DATA=false (когда подключены
 * реальные данные). Значение подставляется на этапе сборки.
 */
export const isDemoData = process.env.NEXT_PUBLIC_DEMO_DATA !== "false";

/**
 * Каталог и карточки товаров уходят в поисковики и sitemap только когда данные настоящие.
 * Пока это моки (isDemoData), выдуманные магазины и цены в выдаче Google были бы обманом.
 * Главная, «О проекте» и политика индексируются всегда.
 */
export const indexCatalogPages = !isDemoData;

/**
 * Контакты проекта. TODO: заменить заглушки реальными данными до публикации.
 * Адрес `.example` и номер из нулей намеренно не настоящие.
 */
export const contacts = {
  email: "hello@looktab.example",
  instagram: "looktab.almaty",
  /** Только цифры, для wa.me. */
  whatsapp: "77000000000",
  /** Как показываем номер на странице. */
  whatsappDisplay: "+7 700 000 00 00",
} as const;

/** Города. Новый город = новая строка здесь + магазины с таким city. */
export const cities: readonly City[] = [
  { slug: "almaty", name: "Алматы", available: true },
  { slug: "astana", name: "Астана", available: false },
  { slug: "shymkent", name: "Шымкент", available: false },
];

export function getCity(slug: string): City | undefined {
  return cities.find((city) => city.slug === slug);
}

export const isDev = process.env.NODE_ENV !== "production";
