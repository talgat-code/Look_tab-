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
  empty: {
    title: "Магазинов пока нет",
    text: "Мы подключаем первые бутики Алматы. Загляните позже.",
  },
};

export const storePage = {
  meta: {
    notFoundTitle: "Магазин не найден",
    description: (name: string, address: string) =>
      `${name}, ${address}: вещи в наличии, цены и размеры, часы работы и контакты.`,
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
  itemsCount: (count: number) => `Найдено: ${count}`,
  empty: {
    title: "Сейчас в наличии ничего нет",
    text: "Магазин обновит каталог — вещи появятся здесь.",
    action: "Смотреть весь каталог",
  },
};

export const profilePage = {
  meta: {
    title: "Профиль",
    description: "Профиль покупателя и вход для магазинов.",
  },
  title: "Профиль",
  buyer: {
    title: "Покупателю регистрация не нужна",
    text: "Избранное хранится в этом браузере. Пишите магазину напрямую из карточки вещи — без аккаунта и паролей.",
    favorites: "Открыть избранное",
  },
  store: {
    eyebrow: "Для магазинов",
    title: "Покажите свои вещи покупателям Алматы",
    text: "Оставьте заявку — поможем подключиться. Вход в кабинет магазина по коду из письма появится в ближайшем обновлении.",
    apply: "Оставить заявку",
    login: "Вход в кабинет",
    soon: "скоро",
  },
};
