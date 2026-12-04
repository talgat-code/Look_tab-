export interface StoreCoordinates {
  lat: number;
  lng: number;
}

export interface Store {
  id: string;
  slug: string;
  name: string;
  /** slug города (City.slug). */
  city: string;
  address: string;
  /** Телефон в международном формате: "+77001234567". */
  phone: string;
  /** Номер WhatsApp только цифрами: "77001234567". */
  whatsapp: string;
  /** Имя профиля без "@" и без URL. */
  instagram?: string;
  /** Путь к логотипу магазина относительно /public, e.g. "/images/stores/shop.jpg". */
  logo?: string;
  workingHours: string;
  description: string;
  coordinates?: StoreCoordinates;
}
