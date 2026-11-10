/**
 * Все тексты интерфейса (русский). В компонентах и страницах русских строк быть не должно:
 * это проверяет ESLint (no-restricted-syntax). Казахский добавится как соседний файл kk.ts
 * с тем же типом — структуру менять не придётся.
 */
export const ru = {
  site: {
    name: "LookTap",
    titleDefault: "LookTap — одежда из магазинов Алматы",
    description:
      "Поиск одежды в магазинах Алматы: фильтры по стилю, размеру и бюджету, актуальные остатки, адрес и связь с продавцом.",
    tagline: "Одежда из магазинов Алматы",
    ogAlt: "LookTap — поиск одежды в магазинах Алматы",
  },

  common: {
    skipToContent: "Перейти к содержимому",
    openMenu: "Открыть меню",
    closeMenu: "Закрыть меню",
    close: "Закрыть",
    loading: "Загрузка",
    city: "Город",
    mainNav: "Основная навигация",
    mobileNav: "Мобильная навигация",
    footerNav: "Навигация в подвале",
    home: "LookTap — на главную",
    backToHome: "На главную",
    tryAgain: "Попробовать снова",
    from: "от",
    to: "до",
  },

  nav: {
    catalog: "Каталог",
    collections: "Подборки",
    stores: "Магазины",
    forStores: "Магазинам",
  },

  footer: {
    about:
      "LookTap помогает найти вещь нужного стиля, размера и цены в местных магазинах. Покупка происходит напрямую у продавца.",
    sections: "Разделы",
    contacts: "Алматы, Казахстан",
    rights: (year: number) => `© ${year} LookTap`,
    draft: "Сайт в разработке",
  },

  home: {
    eyebrow: "Скоро",
    title: "Найти вещь, а не листать витрины",
    lead: "Каталог одежды из местных магазинов Алматы: по стилю, размеру и бюджету. Фото, цена, адрес и способ связи в одной карточке.",
    status: "Сайт в разработке. Первая версия каталога откроется позже.",
    designLink: "Открыть дизайн-кит",
  },

  product: {
    updated: (when: string) => `Обновлено ${when}`,
    sizes: "Размеры",
    price: "Цена",
    oldPrice: "Старая цена",
    availableSizes: "Доступные размеры",
    photoPending: "Фото скоро",
    askAvailability: "Уточнить наличие",
    inStore: "Магазин",
  },

  contact: {
    /** Текст, с которого начинается сообщение магазину в WhatsApp. */
    availabilityMessage: (title: string, size?: string) =>
      size
        ? `Здравствуйте! Подскажите, есть ли в наличии «${title}», размер ${size}?`
        : `Здравствуйте! Подскажите, есть ли в наличии «${title}»?`,
  },

  badges: {
    discount: (percent: number) => `−${percent}%`,
    lastSize: "Последний размер",
    isNew: "Новинка",
  },

  sizePicker: {
    legend: "Размер",
    soldOut: "нет в наличии",
    soldOutShort: "нет",
  },

  filters: {
    title: "Фильтры",
    styles: "Стиль",
    sizes: "Размер",
    price: "Цена, ₸",
    priceFrom: "От",
    priceTo: "До",
    sort: "Сортировка",
    sortNewest: "Сначала новинки",
    sortPriceAsc: "Сначала дешевле",
    sortPriceDesc: "Сначала дороже",
    onlyDiscounted: "Со скидкой",
    onlyLastSize: "Последний размер",
    reset: "Сбросить",
    resultsCount: (count: number) => `Найдено: ${count}`,
  },

  empty: {
    noResultsTitle: "Ничего не нашлось",
    noResultsText: "Попробуйте убрать часть фильтров или выбрать другой размер.",
    reset: "Сбросить фильтры",
  },

  errors: {
    notFoundCode: "404",
    notFoundTitle: "Такой страницы нет",
    notFoundText: "Возможно, ссылка устарела или вещь уже продана. Начните с главной.",
    errorCode: "Ошибка",
    errorTitle: "Что-то сломалось",
    errorText:
      "Мы уже знаем, что страница не загрузилась. Попробуйте обновить её или вернитесь на главную.",
  },

  /** Тексты служебной страницы /design (только dev). */
  design: {
    pageTitle: "Дизайн-кит",
    lead: "Витрина визуального языка LookTap. Страница существует только в режиме разработки: в production она отдаёт 404.",
    sections: {
      palette: "Палитра",
      typography: "Типографика",
      spacing: "Ритм и сетка",
      buttons: "Кнопки",
      forms: "Поля и выбор",
      chips: "Чипы и размеры",
      badges: "Бейджи",
      tabs: "Табы",
      dialog: "Диалог",
      loading: "Скелетоны",
      empty: "Пустое состояние",
      cards: "Карточки товаров",
      layout: "Шапка и подвал",
    },
    palette: {
      paper: "Основной фон",
      paperDeep: "Утопленный фон",
      ink: "Текст и главные кнопки",
      muted: "Второстепенный текст",
      line: "Разделители",
      lineStrong: "Границы полей",
      accent: "Скидки и ключевое действие",
      success: "В наличии",
      contrast: "Контраст",
      onPaper: "на фоне",
    },
    typography: {
      display: "Заголовки: Unbounded",
      text: "Текст: Onest",
      mono: "Метки и цены: IBM Plex Mono",
      sampleXl: "Вещи вашего размера",
      sampleLg: "Худи свободного кроя",
      sampleMd: "Находки до 10 000 ₸",
      sampleBody:
        "Задайте стиль, размер и бюджет, а мы покажем подходящие вещи из магазинов рядом. Цена, размеры и адрес в одной карточке.",
      sampleLabel: "Обновлено вчера",
      sampleGlyphs: "Съешь ещё этих мягких французских булок, да выпей чаю. 0123456789 ₸",
    },
    spacing: {
      scale: "Шкала отступов, шаг 4 px",
      grid: "Сетка: 4 колонки / 8 / 12",
      column: "кол.",
    },
    buttons: {
      primary: "Первичная",
      secondary: "Вторичная",
      ghost: "Текстовая",
      small: "Малая",
      medium: "Средняя",
      large: "Крупная",
      loading: "В загрузке",
      disabled: "Отключена",
      withIcon: "Показать на карте",
      states: "Состояния",
      sizes: "Размеры",
    },
    forms: {
      inputLabel: "Название вещи",
      inputPlaceholder: "Например, худи",
      inputHint: "Ищем по названию и описанию",
      inputErrorLabel: "Максимальная цена",
      inputError: "Введите цену числом",
      selectLabel: "Сортировка",
      priceLabel: "Цена до, ₸",
      sortNewest: "Сначала новинки",
      sortAsc: "Сначала дешевле",
      sortDesc: "Сначала дороже",
    },
    chips: {
      styles: "Стили",
      sizes: "Размеры",
      selected: "Выбран",
      disabled: "Недоступен",
      sizePicker: "Выбор размера на карточке",
    },
    tabs: {
      about: "О магазине",
      items: "Вещи",
      contacts: "Контакты",
      aboutText: "Небольшой магазин базового гардероба в центре Алматы.",
      itemsText: "Здесь будут вещи магазина с актуальным наличием.",
      contactsText: "Адрес, часы работы и способы связи.",
    },
    dialog: {
      open: "Открыть диалог",
      title: "Уточнить наличие",
      description: "Напишите магазину в WhatsApp, чтобы убедиться, что нужный размер есть.",
      confirm: "Написать в WhatsApp",
      cancel: "Отмена",
    },
    empty: {
      title: "Нет вещей в вашем размере",
      text: "Попробуйте другой размер или расширьте бюджет.",
      action: "Сбросить фильтры",
    },
    cards: {
      grid: "Сетка 2 / 3 / 4 колонки на моках",
      states: "Состояния карточки",
      noDiscount: "Без скидки",
      lastSize: "Последний размер и скидка",
      isNew: "Новинка",
    },
    layout: {
      header: "Шапка со всеми пунктами меню",
      footer: "Подвал",
    },
    rules: {
      title: "Чего нет в проекте",
      items: [
        "Градиентов, свечения и размытых пятен",
        "Теней и стекла",
        "Скруглений больше 4 px",
        "Эмодзи вместо иконок",
        "Трёх одинаковых карточек «иконка, заголовок, текст»",
      ],
    },
  },
} as const;

export type Messages = typeof ru;
