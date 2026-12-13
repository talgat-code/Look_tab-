import type { Store } from "@/types";

export const stores: Store[] = [
  {
    id: "store-step-bright",
    slug: "step-bright",
    name: "Step Bright",
    city: "almaty",
    address: "ул. Наурызбай батыра, 50, Алматы",
    phone: "+77064284599",
    whatsapp: "77064284599",
    instagram: "step_bright",
    logo: "/images/stores/step-bright.jpg",
    workingHours: "Ежедневно, 10:00–21:00",
    description:
      "Мужская одежда в Алматы. Доставка по Казпочте бесплатно. Шымкент филиал @shym_stepbright.",
    coordinates: { lat: 43.2566, lng: 76.9286 },
  },
  {
    id: "store-a-dress",
    slug: "a-dress-boutique",
    name: "A Dress Boutique",
    city: "almaty",
    address: "ТРЦ Grand Park, 7 блок, линия Е, бутик 24, Алматы",
    phone: "+77000000002",
    whatsapp: "77000000002",
    instagram: "a_dress_boutique",
    logo: "/images/stores/a-dress-boutique.jpg",
    workingHours: "Ежедневно, 10:00–22:00",
    description:
      "Женская одежда премиального качества по лучшим ценам. Стиль · Качество · Комфорт.",
    coordinates: { lat: 43.2336, lng: 76.9566 },
  },
  {
    id: "store-goldandblack",
    slug: "goldandblack",
    name: "Gold & Black",
    city: "almaty",
    address: "ТРЦ GrandPark, Алматы",
    phone: "+77075551619",
    whatsapp: "77075551619",
    instagram: "goldandblack_almaty",
    logo: "/images/stores/goldandblack.jpg",
    workingHours: "Ежедневно, 10:00–22:00",
    description: "Магазин мужской одежды. Подбираем размер по росту и весу. Доставка по РК и СНГ.",
    coordinates: { lat: 43.2336, lng: 76.9566 },
  },
  {
    id: "store-msw",
    slug: "msw",
    name: "MSW",
    city: "almaty",
    // Адрес, телефон и часы магазин пока не передал: связь через Instagram.
    address: "",
    phone: "",
    whatsapp: "",
    instagram: "msw_shop",
    logo: "/images/stores/msw.jpg",
    workingHours: "",
    description:
      "Мужская одежда: костюмы, трикотаж на молнии, брюки. Цены и наличие — в Instagram магазина.",
  },
];
