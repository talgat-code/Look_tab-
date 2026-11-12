export interface City {
  /** Стабильный идентификатор для URL и фильтров: "almaty". */
  slug: string;
  name: string;
  /** false — город в планах: показывается как «скоро» и недоступен для выбора. */
  available: boolean;
}
