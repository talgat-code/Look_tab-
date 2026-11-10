import type { StyleCollection } from "@/types";

/** Подборки на старте составляются вручную: товар попадает в них через Product.styles. */
export const collections: StyleCollection[] = [
  {
    slug: "basic-wardrobe",
    title: "Базовый гардероб",
    description: "Вещи, на которых держится остальное: однотонные, плотные, без лишнего декора.",
  },
  {
    slug: "streetwear",
    title: "Streetwear",
    description: "Худи, карго и широкие джинсы из магазинов, где знают, что сейчас носят.",
  },
  {
    slug: "classic",
    title: "Классика",
    description: "Пальто, рубашки и брюки со стрелкой: то, что не выходит из моды.",
  },
  {
    slug: "sport",
    title: "Спорт",
    description: "Одежда для движения: от пробежки до зала.",
  },
  {
    slug: "relaxed-fit",
    title: "Свободный крой",
    description: "Оверсайз и прямые силуэты, в которых удобно весь день.",
  },
  {
    slug: "for-study",
    title: "Для учёбы",
    description: "Практичные вещи на каждый день: удобно в аудитории и по дороге домой.",
  },
  {
    slug: "warm-layer",
    title: "Тёплый слой",
    description: "Шерсть, трикотаж и стёганые куртки для алматинской зимы.",
  },
  {
    slug: "budget-finds",
    title: "Находки до 10 000 ₸",
    description: "Хорошие вещи дешевле десяти тысяч тенге.",
  },
];
