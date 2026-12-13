/** Тексты страниц магазинов и профиля. */
export const storesPage = {
  meta: {
    title: "Магазины Алматы",
    description: "Бутики Алматы в LookTab: адреса, часы работы, контакты и вещи в наличии.",
  },
  title: "Магазины",
  lead: "Бутики Алматы, которые показывают свои вещи в LookTab. Покупка — напрямую у магазина.",
  items: ["вещь", "вещи", "вещей"] as const,
  itemsCount: (count: number, word: string) => `${count} ${word}`,
  /** Подпись карточки магазина без вещей в каталоге. */
  soon: "Скоро обновление",
  photos: "Фото из бутика",
  empty: {
    title: "Магазинов пока нет",
    text: "Мы подключаем первые бутики Алматы. Загляните позже.",
  },
};

export const storePage = {
  meta: {
    notFoundTitle: "Магазин не найден",
    description: (name: string, address: string) =>
      `${address ? `${name}, ${address}` : name}: вещи в наличии, цены и размеры, контакты.`,
  },
  breadcrumbLabel: "Хлебные крошки",
  address: "Адрес",
  openMap: "Открыть в 2ГИС",
  hours: "Часы работы",
  contacts: "Связаться",
  whatsapp: "WhatsApp",
  call: "Позвонить",
  instagram: "Instagram",
  itemsTitle: "Вещи в наличии",
  itemsCount: (count: number) => `Всего: ${count}`,
  empty: {
    title: "Скоро будет обновление",
    text: "Бутик готовит фото, цены и размеры. Загляните чуть позже, а пока посмотрите скидки других магазинов.",
    action: "Смотреть скидки",
  },
  gallery: {
    title: "Фото из бутика",
    note: "Цены и наличие уточняйте у магазина в Instagram.",
    alt: (store: string, n: number) => `${store}: фото из бутика ${n}`,
  },
  addressPending: "Адрес уточняется — напишите магазину в Instagram",
};
