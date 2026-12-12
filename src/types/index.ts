import type { Product } from "./product";
import type { Color } from "./catalog-dictionaries";
import type { Store } from "./store";

export type { City } from "./city";
export type { Store, StoreCoordinates } from "./store";
export type { Category } from "./category";
export type { Color, Gender, GenderFilter, SizeSystem } from "./catalog-dictionaries";
export type { StyleCollection } from "./collection";
export type { Product, ProductImage, ProductStatus, ProductVariant } from "./product";
export type { TrackingEvent, TrackingEventType } from "./tracking";
export type { AccountProfile, AccountRole, ProfilePatch } from "./account";
export type {
  AdminLead,
  AdminStore,
  DashboardImage,
  DashboardProduct,
  DashboardStore,
  Moderation,
  ProductInput,
  StoreStats,
  StoreStatus,
} from "./dashboard";
export type { Paginated, ProductQuery, ProductSort } from "./query";
export type { CatalogFacets, FacetOption, PriceRange, SizeFacetGroup } from "./facets";

/**
 * Товар вместе с магазином и цветами из справочника (в порядке вариантов): то, что нужно
 * карточке и странице товара. Неизвестный slug цвета превращается в цвет с нейтральным оттенком.
 */
export type ProductWithStore = Product & { store: Store; colors: Color[] };
