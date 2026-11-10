import type { Store } from "@/types";

export const stores: Store[] = [
  {
    id: "store-basis",
    slug: "basis",
    name: "Basis",
    city: "almaty",
    address: "ул. Жибек Жолы, 50, Алматы",
    phone: "+77000000001",
    whatsapp: "77000000001",
    instagram: "basis.almaty",
    workingHours: "Ежедневно, 10:00–21:00",
    description:
      "Базовый гардероб без лишнего: плотный хлопок, прямые кроя, спокойные цвета. Вещи на каждый день и для учёбы.",
    coordinates: { lat: 43.2591, lng: 76.9446 },
  },
  {
    id: "store-dala-street",
    slug: "dala-street",
    name: "Dala Street",
    city: "almaty",
    address: "пр. Достык, 105, Алматы",
    phone: "+77000000002",
    whatsapp: "77000000002",
    instagram: "dala.street",
    workingHours: "Ежедневно, 11:00–22:00",
    description:
      "Уличная одежда свободного кроя и спорт: худи, карго, широкие джинсы. Небольшие партии, размеры уходят быстро.",
    coordinates: { lat: 43.2336, lng: 76.9566 },
  },
  {
    id: "store-atelier-merey",
    slug: "atelier-merey",
    name: "Ателье Мерей",
    city: "almaty",
    address: "ул. Кабанбай батыра, 69, Алматы",
    phone: "+77000000003",
    whatsapp: "77000000003",
    workingHours: "Пн–Сб, 10:00–20:00",
    description:
      "Классика и тёплый слой: пальто, пиджаки, шерстяной трикотаж. Подгонка по фигуре в день покупки.",
    coordinates: { lat: 43.2563, lng: 76.9419 },
  },
];
