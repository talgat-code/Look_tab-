import { z } from "zod";

/** Одна схема на клиент и сервер: что можно прислать в POST /api/events. */
export const TRACKING_TYPES = ["card_view", "favorite_add", "contact_click", "store_view"] as const;

/** Идентификаторы из базы (UUID) или моков («p-001», «store-…»): только безопасные символы. */
const id = z
  .string()
  .max(64)
  .regex(/^[A-Za-z0-9-]+$/);

export const trackingEventSchema = z.object({
  type: z.enum(TRACKING_TYPES),
  productId: id.optional(),
  storeId: id.optional(),
  source: z
    .string()
    .max(60)
    .regex(/^[a-z0-9:_-]+$/)
    .optional(),
});

export const MAX_EVENTS_PER_BATCH = 20;

export const trackingBatchSchema = z.object({
  events: z.array(trackingEventSchema).min(1).max(MAX_EVENTS_PER_BATCH),
});

export type TrackingInput = z.infer<typeof trackingEventSchema>;
