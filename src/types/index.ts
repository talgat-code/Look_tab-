import type { Product } from "./product";
import type { Store } from "./store";

export type { City } from "./city";
export type { Store, StoreCoordinates } from "./store";
export type { Category } from "./category";
export type { StyleCollection } from "./collection";
export type {
  Product,
  ProductImage,
  ProductStatus,
  ProductVariant,
} from "./product";
export type { TrackingEvent, TrackingEventType } from "./tracking";
export type { Paginated, ProductQuery, ProductSort } from "./query";

/** Товар вместе с магазином: то, что нужно карточке. */
export type ProductWithStore = Product & { store: Store };
