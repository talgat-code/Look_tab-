import type { Gender } from "./catalog-dictionaries";

export type ProductStatus = "active" | "sold_out" | "hidden";

export interface ProductVariant {
  size: string;
  /** Color.slug из справочника цветов. */
  color: string;
  inStock: boolean;
}

export interface ProductImage {
  /** null — фото ещё нет, показывается плейсхолдер с подписью. */
  src: string | null;
  alt: string;
  /** Подпись для плейсхолдера. */
  caption?: string;
}

export interface Product {
  id: string;
  slug: string;
  storeId: string;
  title: string;
  description: string;
  /** Category.slug */
  category: string;
  gender: Gender;
  /** StyleCollection.slug[] */
  styles: string[];
  /** Текущая цена в тенге, целое число. */
  price: number;
  /** Цена до скидки; задана только если выше price. */
  oldPrice?: number;
  currency: "KZT";
  images: ProductImage[];
  variants: ProductVariant[];
  /** Когда товар появился в LookTab (ISO 8601). Нужен для «Новинок». */
  createdAt: string;
  /** Когда магазин последний раз подтвердил наличие (ISO 8601). */
  updatedAt: string;
  status: ProductStatus;
}
