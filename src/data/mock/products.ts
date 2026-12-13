import type { Product, ProductImage, ProductVariant } from "@/types";
import { LETTER_SIZES_XXL, buildVariants, daysAgo } from "./helpers";
import { colors } from "./colors";

/**
 * Настоящие вещи бутиков-партнёров с их фото и ценами (декабрь 2026).
 * Фото лежат в public/images/products/<slug>/1.webp. Магазин без фото товаров
 * в каталоге не показывает плейсхолдеры: на его странице «Скоро будет обновление».
 */

type ProductSeed = Omit<Product, "currency" | "images" | "variants" | "createdAt" | "updatedAt"> & {
  /** Размеры, которые вообще производятся для модели. */
  sizes: readonly string[];
  /** Цвет → размеры в наличии. */
  stock: Record<string, readonly string[]>;
  /** Сколько фото в public/images/products/<slug>/ (1.webp, 2.webp, …). */
  photos: number;
  /** Сколько дней назад товар появился в каталоге. */
  addedDaysAgo: number;
  /** Сколько дней назад магазин подтвердил наличие. */
  updatedDaysAgo: number;
};

const colorSlugs = new Map(colors.map((color) => [color.title, color.slug]));

function colorSlug(title: string): string {
  const slug = colorSlugs.get(title);
  if (!slug) throw new Error(`Цвет «${title}» отсутствует в справочнике src/data/mock/colors.ts`);
  return slug;
}

function make(seed: ProductSeed): Product {
  const { sizes, stock, photos, addedDaysAgo, updatedDaysAgo, ...rest } = seed;
  // В моках цвета записаны по-русски для читаемости; в данных хранится slug справочника.
  const stockBySlug = Object.fromEntries(
    Object.entries(stock).map(([title, inStock]) => [colorSlug(title), inStock]),
  );
  const variants: ProductVariant[] = buildVariants(sizes, stockBySlug);
  const images: ProductImage[] = Array.from({ length: photos }, (_, i) => ({
    src: `/images/products/${seed.slug}/${i + 1}.webp`,
    alt: `${seed.title}, фото ${i + 1}`,
  }));
  return {
    ...rest,
    currency: "KZT",
    images,
    variants,
    createdAt: daysAgo(addedDaysAgo),
    updatedAt: daysAgo(updatedDaysAgo),
  };
}

const SHOES = ["40", "41", "42", "43", "44", "45", "46"] as const;

export const products: Product[] = [
  // ───────────── A Dress Boutique ─────────────
  make({
    id: "p-ad-01",
    slug: "futbolka-chernaya-bazovaya",
    storeId: "store-a-dress",
    title: "Чёрная базовая футболка",
    description: "Прямой крой, круглый вырез. Скидка 50% — остался размер S.",
    category: "tshirts",
    gender: "unisex",
    styles: ["basic-wardrobe", "budget-finds"],
    price: 4495,
    oldPrice: 8990,
    status: "active",
    sizes: LETTER_SIZES_XXL,
    stock: { чёрный: ["S"] },
    photos: 1,
    addedDaysAgo: 1,
    updatedDaysAgo: 0,
  }),
  make({
    id: "p-ad-02",
    slug: "kurtka-rubashka-s-karmanami",
    storeId: "store-a-dress",
    title: "Куртка-рубашка с карманами",
    description: "Четыре накладных кармана, кулиска на талии. Скидка 70% — остался размер L.",
    category: "outerwear",
    gender: "unisex",
    styles: ["streetwear", "budget-finds"],
    price: 8997,
    oldPrice: 29990,
    status: "active",
    sizes: LETTER_SIZES_XXL,
    stock: { чёрный: ["L"] },
    photos: 1,
    addedDaysAgo: 1,
    updatedDaysAgo: 0,
  }),
  make({
    id: "p-ad-03",
    slug: "zhaket-bez-vorotnika-temno-sinij",
    storeId: "store-a-dress",
    title: "Жакет без воротника",
    description: "Тёмно-синий жакет свободного кроя на подкладке. Скидка 70%, размеры XL и XXL.",
    category: "outerwear",
    gender: "women",
    styles: ["classic", "relaxed-fit"],
    price: 10497,
    oldPrice: 34990,
    status: "active",
    sizes: LETTER_SIZES_XXL,
    stock: { "тёмно-синий": ["XL", "XXL"] },
    photos: 1,
    addedDaysAgo: 1,
    updatedDaysAgo: 0,
  }),

  // ───────────── Step Bright ─────────────
  make({
    id: "p-sb-01",
    slug: "rubashka-v-polosku-s-vyshivkoj",
    storeId: "store-step-bright",
    title: "Рубашка в полоску с вышивкой",
    description: "Голубая полоска, нагрудные карманы, вышивка на груди и манжете. Размер M.",
    category: "shirts",
    gender: "men",
    styles: ["streetwear", "for-study"],
    price: 11893,
    oldPrice: 16990,
    status: "active",
    sizes: LETTER_SIZES_XXL,
    stock: { голубой: ["M"] },
    photos: 1,
    addedDaysAgo: 2,
    updatedDaysAgo: 0,
  }),
  make({
    id: "p-sb-02",
    slug: "longsliv-henli-molochnyj",
    storeId: "store-step-bright",
    title: "Лонгслив-хенли",
    description: "Молочный лонгслив с планкой на пуговицах. Скидка 50% — размер XXL.",
    category: "tshirts",
    gender: "men",
    styles: ["basic-wardrobe", "budget-finds"],
    price: 8495,
    oldPrice: 16990,
    status: "active",
    sizes: LETTER_SIZES_XXL,
    stock: { молочный: ["XXL"] },
    photos: 1,
    addedDaysAgo: 2,
    updatedDaysAgo: 0,
  }),
  make({
    id: "p-sb-03",
    slug: "kurtka-olivkovaya-iz-denima",
    storeId: "store-step-bright",
    title: "Оливковая куртка из денима",
    description: "Классическая джинсовая куртка в оливковом цвете. Скидка 70% — размер XL.",
    category: "outerwear",
    gender: "men",
    styles: ["streetwear", "budget-finds"],
    price: 5997,
    oldPrice: 19990,
    status: "active",
    sizes: LETTER_SIZES_XXL,
    stock: { оливковый: ["XL"] },
    photos: 1,
    addedDaysAgo: 2,
    updatedDaysAgo: 0,
  }),
  make({
    id: "p-sb-04",
    slug: "bomber-chernyj-na-molnii",
    storeId: "store-step-bright",
    title: "Чёрный бомбер на молнии",
    description: "Воротник-стойка, карманы на молниях, трикотажные манжеты. Размеры XL и XXL.",
    category: "outerwear",
    gender: "men",
    styles: ["streetwear", "warm-layer"],
    price: 11893,
    oldPrice: 16990,
    status: "active",
    sizes: LETTER_SIZES_XXL,
    stock: { чёрный: ["XL", "XXL"] },
    photos: 1,
    addedDaysAgo: 2,
    updatedDaysAgo: 0,
  }),
  make({
    id: "p-sb-05",
    slug: "oksfordy-korichnevye",
    storeId: "store-step-bright",
    title: "Коричневые оксфорды",
    description: "Классические туфли на шнуровке. Скидка 50% — размеры 45 и 46.",
    category: "shoes",
    gender: "men",
    styles: ["classic"],
    price: 11995,
    oldPrice: 23990,
    status: "active",
    sizes: SHOES,
    stock: { коричневый: ["45", "46"] },
    photos: 1,
    addedDaysAgo: 2,
    updatedDaysAgo: 0,
  }),
  make({
    id: "p-sb-06",
    slug: "chelsi-korichnevye",
    storeId: "store-step-bright",
    title: "Коричневые челси",
    description: "Ботинки челси на рифлёной подошве, резинки по бокам. Скидка 50% — размер 44.",
    category: "shoes",
    gender: "men",
    styles: ["classic", "warm-layer"],
    price: 12995,
    oldPrice: 25990,
    status: "active",
    sizes: SHOES,
    stock: { коричневый: ["44"] },
    photos: 1,
    addedDaysAgo: 2,
    updatedDaysAgo: 0,
  }),
];
