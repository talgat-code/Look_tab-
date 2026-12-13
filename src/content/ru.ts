/**
 * Все тексты интерфейса (русский). В компонентах и страницах русских строк быть не должно:
 * это проверяет ESLint (no-restricted-syntax). Казахский добавится как соседний файл kk.ts
 * с тем же типом — структуру менять не придётся.
 *
 * Тексты страниц лежат в соседних файлах (landing, catalog, leads, pages) и собираются здесь.
 */
import { catalogPage, favorites, productPage } from "./catalog";
import { landing } from "./landing";
import { leads } from "./leads";
import { pages } from "./pages";
import { auth, profilePage } from "./account";
import { admin, dashboard } from "./dashboard";
import { storePage, storesPage } from "./stores";

export const ru = {
  site: {
    name: "LookTab",
    titleDefault: "LookTab — одежда из магазинов Алматы",
    description:
      "Поиск одежды в магазинах Алматы: фильтры по стилю, размеру и бюджету, актуальные остатки, адрес и связь с продавцом.",
    tagline: "Одежда из магазинов Алматы",
    ogAlt: "LookTab — поиск одежды в магазинах Алматы",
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
    home: "LookTab — на главную",
    backToHome: "На главную",
    tryAgain: "Попробовать снова",
    from: "от",
    to: "до",
    soon: "скоро",
    optional: "необязательно",
    opensInNewTab: "откроется в новой вкладке",
  },

  nav: {
    home: "Главная",
    catalog: "Каталог",
    stores: "Магазины",
    profile: "Профиль",
    forStores: "Магазинам",
    favorites: "Избранное",
    about: "О проекте",
    privacy: "Политика конфиденциальности",
  },

  cityPicker: {
    open: (city: string) => `Город: ${city}. Сменить город`,
    title: "Город",
    soon: "скоро",
    current: "выбран",
  },

  search: {
    label: "Поиск одежды и магазинов",
    placeholder: "Найти одежду или магазин",
    submit: "Найти",
    filters: "Фильтры",
  },

  header: {
    /** aria-label ссылки на избранное: число добавляется, когда есть что считать. */
    favorites: (count: number) => (count > 0 ? `Избранное, товаров: ${count}` : "Избранное"),
    /** Добавка к подписи «Избранное» в нижнем меню. */
  },

  footer: {
    about:
      "LookTab помогает найти вещь нужного стиля, размера и цены в местных магазинах. Покупка происходит напрямую у продавца.",
    stage: "Запускаемся в Алматы с первым магазином-партнёром.",
    sections: "Разделы",
    contactsTitle: "Контакты",
    contactEmail: "Почта",
    contactInstagram: "Instagram",
    contactWhatsapp: "WhatsApp",
    city: "Алматы, Казахстан",
    rights: (year: number) => `© ${year} LookTab`,
    demo: "Демо-данные: магазины, цены и наличие в каталоге показаны для примера.",
  },

  demo: {
    /** Пометка на карточках и в подвале, пока данные не настоящие. */
    label: "Демо-данные",
  },

  product: {
    updated: (when: string) => `Обновлено ${when}`,
    sizes: "Размеры",
    price: "Цена",
    oldPrice: "Старая цена",
    availableSizes: "Доступные размеры",
    photoPending: "Фото скоро",
    photoAlt: (title: string, n: number) => `${title}, фото ${n}`,
    askAvailability: "Уточнить наличие",
    confirmed: (when: string) => `Наличие подтверждено ${when}`,
    staleConfirmed: (when: string) => `Наличие подтверждали ${when}, уточните у магазина`,
    inStore: "Магазин",
  },

  contact: {
    /**
     * Сообщение магазину в WhatsApp. Размер, цвет, цена и ссылка на товар вставляются, если известны;
     * цена уже отформатирована (formatPrice).
     */
    availabilityMessage: (
      title: string,
      details: { size?: string; color?: string; price?: string; url?: string },
    ) => {
      const parts = [
        title,
        details.size ? `размер ${details.size}` : null,
        details.color ?? null,
        details.price ?? null,
      ].filter(Boolean);
      const text = `Здравствуйте! Увидел(а) на LookTab: ${parts.join(", ")}. Есть ли в наличии?`;
      return details.url ? `${text}\n${details.url}` : text;
    },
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
    errorText: "Страница не загрузилась. Попробуйте обновить её или вернитесь на главную.",
  },

  /** Тексты служебной страницы /design (только dev). */
  landing,
  catalogPage,
  productPage,
  favorites,
  leads,
  pages,
  storesPage,
  storePage,
  profilePage,
  auth,
  dashboard,
  admin,

  design: {
    pageTitle: "Дизайн-кит",
    lead: "Витрина визуального языка LookTab. Страница существует только в режиме разработки: в production она отдаёт 404.",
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
      feedback: "Уведомления",
      stats: "Статистика кабинета",
      accordion: "Аккордеон",
      pages: "Хлебные крошки и страницы",
      favorite: "Избранное",
      deals: "Предложения недели и магазины",
    },
    palette: {
      usage: {
        paper: "Основной фон",
        "paper-deep": "Плейсхолдеры, утопленные поля",
        surface: "Карточки, панели, поля ввода",
        ink: "Текст",
        muted: "Второстепенный текст",
        line: "Разделители",
        "line-strong": "Границы полей и плиток",
        brand: "Главные кнопки, активные чипы и вкладки",
        "brand-deep": "Наведение на главную кнопку",
        "brand-soft": "Выбранное, мягкие подсказки",
        "on-brand": "Текст на зелёном и тёмном",
        ok: "Точка «наличие подтверждено»",
        sale: "Только скидки",
        "sale-soft": "Плашка скидки",
        danger: "Ошибки, «продано», устаревшие данные",
        night: "Тёмный баннер",
        "night-muted": "Текст на тёмном баннере",
      },
      contrast: "Контраст",
      onPaper: "на фоне",
    },
    typography: {
      display: "Заголовки: Onest 700",
      text: "Текст: Onest 400–500",
      mono: "Цены и размеры: Onest, tabular-nums",
      sampleXl: "Вещи вашего размера",
      sampleLg: "Худи свободного кроя",
      sampleMd: "Находки до 10 000 ₸",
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
    forms2: {
      checkbox: "Согласен на обработку данных",
      checkboxError: "Нужно согласие на обработку данных",
      textareaLabel: "Сообщение",
      textareaHint: "Необязательно",
    },
    stats: {
      title: "Последние 14 дней",
      views: "просмотры",
      contacts: "переходы",
      day: (n: number, views: number, contacts: number) =>
        `${n} декабря: просмотров ${views}, переходов ${contacts}`,
    },
    feedback: {
      infoTitle: "Информация",
      infoText: "Нейтральное сообщение рядом с контентом.",
      warningTitle: "Данные могли устареть, уточните наличие",
      warningText: "Магазин последний раз обновлял данные 3 недели назад.",
      successTitle: "Заявка отправлена",
      successText: "Мы свяжемся с вами по указанному номеру.",
      errorTitle: "Заявка не отправилась",
      errorText: "Проверьте интернет и попробуйте ещё раз.",
    },
    accordion: {
      q1: "Можно ли купить на LookTab?",
      a1: "Пока нет: мы помогаем найти вещь и дойти до продавца.",
      q2: "Нужно ли бронировать?",
      a2: "Обязательной брони нет.",
    },
    pages: {
      crumbs: ["Главная", "Каталог", "Худи базовое"],
      pagination: "Пагинация",
    },
    favorite: {
      card: "Кнопка на карточке",
      inline: "Кнопка с подписью",
    },
    rules: {
      title: "Чего нет в проекте",
      items: [
        "Градиентов, свечения и размытых пятен",
        "Стекла и жёстких теней: только мягкие тени карточек и нижней панели",
        "Красного вне скидок и ошибок",
        "Эмодзи вместо иконок",
        "Трёх одинаковых карточек «иконка, заголовок, текст»",
      ],
    },
  },
} as const;

export type Messages = typeof ru;
