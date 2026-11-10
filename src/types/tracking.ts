export type TrackingEventType = "card_view" | "favorite_add" | "contact_click" | "store_view";

export interface TrackingEvent {
  type: TrackingEventType;
  productId?: string;
  storeId?: string;
  /** Откуда пришёл пользователь: "catalog", "collection:streetwear", "search" и т. п. */
  source?: string;
  /** ISO 8601 */
  createdAt: string;
}
