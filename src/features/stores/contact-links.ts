import { ru } from "@/content/ru";
import type { Product, Store } from "@/types";

/** wa.me принимает номер только из цифр, без «+». */
export function buildWhatsAppLink(store: Pick<Store, "whatsapp">, message?: string): string {
  const digits = store.whatsapp.replace(/\D/g, "");
  const base = `https://wa.me/${digits}`;
  return message ? `${base}?text=${encodeURIComponent(message)}` : base;
}

/** Ссылка «Уточнить наличие»: открывает чат магазина с готовым сообщением о товаре. */
export function buildAvailabilityLink(
  store: Pick<Store, "whatsapp">,
  product: Pick<Product, "title">,
  size?: string,
): string {
  return buildWhatsAppLink(store, ru.contact.availabilityMessage(product.title, size));
}

export function buildPhoneLink(store: Pick<Store, "phone">): string {
  return `tel:+${store.phone.replace(/\D/g, "")}`;
}

export function buildInstagramLink(store: Pick<Store, "instagram">): string | null {
  const handle = store.instagram?.replace(/^@/, "").trim();
  return handle ? `https://instagram.com/${encodeURIComponent(handle)}` : null;
}
