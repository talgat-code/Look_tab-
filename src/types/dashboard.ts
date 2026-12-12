import type { ProductWithStore } from "./index";
import type { ProductStatus } from "./product";
import type { Store } from "./store";

export type StoreStatus = "pending" | "approved" | "blocked";
export type Moderation = "ok" | "blocked";

/** Магазин в кабинете: со статусом проверки и ролью пользователя. */
export interface DashboardStore extends Store {
  status: StoreStatus;
  memberRole: "owner" | "editor";
  productCount: number;
}

export interface DashboardImage {
  id: string;
  /** Путь в бакете product-images (или null для плейсхолдера). */
  path: string | null;
  url: string | null;
  alt: string;
}

/** Товар в кабинете: включая скрытые, с модерацией и фото по id. */
export type DashboardProduct = ProductWithStore & {
  moderation: Moderation;
  imageItems: DashboardImage[];
};

export interface ProductInput {
  title: string;
  description: string;
  category: string;
  gender: "women" | "men" | "unisex";
  price: number;
  oldPrice: number | null;
  status: ProductStatus;
  styles: string[];
  variants: { size: string; color: string; inStock: boolean }[];
}

export interface StoreStats {
  days: number;
  totals: Partial<Record<"card_view" | "favorite_add" | "contact_click" | "store_view", number>>;
  topProducts: { productId: string; views: number; contacts: number }[];
  daily: { day: string; views: number; contacts: number }[];
}

export interface AdminLead {
  id: string;
  storeName: string;
  city: string;
  contactName: string;
  phone: string;
  instagram: string | null;
  message: string;
  status: "new" | "approved" | "rejected";
  storeId: string | null;
  registered: boolean;
  createdAt: string;
}

export interface AdminStore extends Store {
  status: StoreStatus;
  productCount: number;
  createdAt: string;
}
