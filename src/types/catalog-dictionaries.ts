/** Для кого вещь. В фильтре «Женщинам» и «Мужчинам» унисекс попадает в обе выдачи. */
export type Gender = "women" | "men" | "unisex";

/** Пол, который выбирают в фильтре. */
export type GenderFilter = Exclude<Gender, "unisex">;

/** Цвет из справочника. В вариантах товара хранится slug. */
export interface Color {
  /** Латиница для URL: "black", "dark-grey". */
  slug: string;
  /** Название для людей: «чёрный». */
  title: string;
  /** Оттенок для кружка-свотча: "#1c1b1a". */
  hex: string;
}

/**
 * Размерная сетка категории: буквенная (XS–XXL), российская (40–56),
 * джинсовая по талии (W26–W38), обувная (35–46).
 */
export type SizeSystem = "letter" | "ru" | "jeans" | "shoes";
