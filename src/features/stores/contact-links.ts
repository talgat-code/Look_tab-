import { ru } from "@/content/ru";
import { formatPrice } from "@/lib/format-price";
import type { Product, Store } from "@/types";

/** wa.me принимает номер только из цифр, без «+». */
export function buildWhatsAppLink(store: Pick<Store, "whatsapp">, message?: string): string {
  const digits = store.whatsapp.replace(/\D/g, "");
  const base = `https://wa.me/${digits}`;
  return message ? `${base}?text=${encodeURIComponent(message)}` : base;
}

export function buildPhoneLink(store: Pick<Store, "phone">): string {
  return `tel:+${store.phone.replace(/\D/g, "")}`;
}

export function buildInstagramLink(store: Pick<Store, "instagram">): string | null {
  const handle = store.instagram?.replace(/^@/, "").trim();
  return handle ? `https://instagram.com/${encodeURIComponent(handle)}` : null;
}

/** Поиск адреса в 2ГИС: точных координат у магазинов нет, поиск по адресу находит здание. */
export function build2GisLink(store: Pick<Store, "address" | "city">): string {
  return `https://2gis.kz/${encodeURIComponent(store.city)}/search/${encodeURIComponent(store.address)}`;
}

interface AvailabilityContext {
  size?: string;
  color?: string;
  /** Полная ссылка на товар: магазин сразу видит, о какой вещи речь. */
  url?: string;
}

/** Текст сообщения магазину. Неразрывные пробелы в цене заменены обычными, чтобы чат выглядел естественно. */
export function buildAvailabilityMessage(
  product: Pick<Product, "title" | "price">,
  context: AvailabilityContext = {},
): string {
  return ru.contact.availabilityMessage(product.title, {
    size: context.size,
    color: context.color,
    url: context.url,
    price: formatPrice(product.price).replaceAll(" ", " "),
  });
}

export interface AvailabilityLink {
  href: string;
  kind: "whatsapp" | "phone";
}

/**
 * «Написать в WhatsApp»: чат с готовым сообщением, если у магазина есть WhatsApp,
 * иначе звонок. Выбранные размер и цвет подставляются в сообщение.
 */
export function buildAvailabilityLink(
  store: Pick<Store, "whatsapp" | "phone">,
  product: Pick<Product, "title" | "price">,
  context: AvailabilityContext = {},
): AvailabilityLink {
  if (store.whatsapp.replace(/\D/g, "")) {
    return {
      kind: "whatsapp",
      href: buildWhatsAppLink(store, buildAvailabilityMessage(product, context)),
    };
  }
  return { kind: "phone", href: buildPhoneLink(store) };
}
