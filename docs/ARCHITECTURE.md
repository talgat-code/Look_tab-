# Архитектура

## Стек

Next.js 16 (App Router), React 19, TypeScript (strict), Tailwind CSS 4, Radix UI (только Dialog и Tabs), lucide-react, Vitest. Подробные версии и причины выбора: [DECISIONS.md](./DECISIONS.md).

## Слои и правила импортов

```
app  →  features  →  components  →  lib  →  types
          features  →  server      →  lib  →  types
```

Импортировать можно только «вниз» по стрелкам: `features` используют `components` и `server`, а `components` про `features` и `server` не знают. Клиентские кнопки (избранное, действия на карточке) приходят в `components` **слотами** из `app` и `features` (`Header.favorites`, `ProductCard.action`). Листовые модули `content`, `config` и `data/mock` не зависят от слоёв выше и доступны там, где это явно разрешено ниже.

| Слой             | Что здесь                                                                  | Может импортировать                                         | Нельзя                                   |
| ---------------- | -------------------------------------------------------------------------- | ----------------------------------------------------------- | ---------------------------------------- |
| `src/app`        | страницы, layout, route handlers, SEO-файлы                                | всё ниже                                                    | `data/mock` напрямую                     |
| `src/features`   | доменная логика и клиентские острова: каталог, избранное, заявки, магазины | `components`, `server`, `lib`, `types`, `content`, `config` | `app`, `data/mock`                       |
| `src/components` | презентационные компоненты (ui, layout, catalog, marketing)                | `lib`, `types`, `content`, `config`                         | `app`, `features`, `server`, `data/mock` |
| `src/server`     | интерфейсы и реализации доступа к данным                                   | `lib`, `types`, `data/mock`                                 | `app`, `components`, `features`          |
| `src/lib`        | чистые утилиты: `cn`, `formatPrice`, даты, `url-state`, палитра            | `types`                                                     | всё остальное                            |
| `src/types`      | доменные типы                                                              | ничего                                                      | всё                                      |
| `src/content`    | все тексты интерфейса (`ru.ts`)                                            | ничего                                                      | —                                        |
| `src/config`     | `site.ts`, `navigation.ts`, `fonts.ts`                                     | `types`                                                     | —                                        |
| `src/data/mock`  | моковые данные                                                             | `types`                                                     | читать может **только** `src/server`     |

Правила проверяет ESLint (`eslint.config.mjs`), а не договорённость на словах:

- `data/mock` недоступен нигде, кроме `server`;
- `components` не импортируют `server`, `features` и `app`: данные приходят **пропсами и слотами**, их загружает страница или `features`;
- `lib` и `types` не знают про UI и сервер;
- в `.tsx` из `src/app` и `src/components` запрещены строки с кириллицей: тексты берутся из `src/content/ru.ts`.

## Поток данных

```
page.tsx (server component)
   │  getCatalog(searchParams)           ← features/catalog
   ▼
productRepository.list(query)            ← server/repositories (интерфейс)
   │
   ▼
mock реализация  →  data/mock            (позже: Prisma → PostgreSQL)
   │
   ▼
ProductWithStore[]  ──props──▶  <ProductGrid /> / <ProductCard />
```

Фильтры живут в URL: `lib/url-state.ts` переводит `?size=L&priceMax=18000&sale=1` в `ProductQuery` и обратно, битые значения отбрасываются. Каталог можно открыть по ссылке и поделиться ей.

### Каталог (`/catalog`)

```
searchParams → parseProductQuery → normalizeSearchText ──changed──▶ redirect на чистый адрес
                                          │  (из «худи, размер L, до 18 000 ₸» → q, size, priceMax)
                                          ▼
              <Suspense key=адрес> getCatalogFor(urlQuery) → productRepository.list(query)
                                          │
                                          ▼
   buildActiveFilters(чипы-ссылки) · ProductGrid + FavoriteButton · Pagination (ссылки) · CatalogEmpty
```

- Условия **из адреса** (`urlQuery`) и условия **запроса** (`query` = адрес + город и размер страницы по умолчанию) разделены: ссылки строятся из первых, чтобы `city=almaty` не попадал в URL.
- Боковая панель (`CatalogSidebar`) меняет адрес через `router.push` с `useOptimistic`; мобильная шторка (`CatalogFilterSheet`) держит черновик и считает результаты через `/api/catalog/count`.
- SEO: `getCatalogSeo` решает, что индексировать; в демо-режиме каталог и карточки `noindex` (`config/site.ts → indexCatalogPages`).

### Карточка товара (`/product/[slug]`)

`getBySlug(slug, { includeUnavailable: true })` → hidden даёт `notFound()`, sold_out показывает «Нет в наличии» и «Похожие вещи» (`listSimilar`). Покупательский блок (`features/catalog/ProductPurchase`) — клиентский остров: цвет, размер и ссылка «Уточнить наличие» из `features/stores/contact-links`.

### Избранное

```
localStorage ⇄ createFavoritesStore ⇄ useSyncExternalStore ⇄ FavoriteButton / FavoritesLink / FavoritesView
                                                                                      │
                                         GET /api/products?ids=… ◀────────────────────┘
                                         resolveFavorites → available | sold_out | gone
```

Сервер ничего не знает о списке: он хранится только в браузере. API лишь сообщает текущее состояние сохранённых id.

### Заявка магазина

```
LeadForm (клиент, маска, zod) ──POST /api/leads──▶ processLead
     honeypot → rate limit по IP → parseLead (zod) → dryRun? → файл data/leads.jsonl + Telegram
```

Заявка принята, если записалась хотя бы одним каналом. Подробности и ограничения: [DECISIONS.md](./DECISIONS.md).

## API (route handlers)

| Метод и путь                | Назначение                                                    | Ответ                                                              |
| --------------------------- | ------------------------------------------------------------- | ------------------------------------------------------------------ |
| `POST /api/leads`           | заявка магазина                                               | 200 `{ok:true}` · 400 `{errors}` · 413 · 429 + `Retry-After` · 500 |
| `GET /api/products?ids=a,b` | состояние сохранённых товаров (избранное), до 100 id          | `{items: FavoriteEntry[]}` · 400 при странных id                   |
| `GET /api/catalog/count?…`  | сколько вещей подходит под фильтры (параметры как у каталога) | `{total: number}`                                                  |
| `GET /api/health`           | проверка живости                                              | `{status:"ok"}`                                                    |

Все `/api/` закрыты в `robots.txt`.

## Репозитории

Интерфейсы в `src/server/repositories/types.ts`:

- `ProductRepository` (методы ниже);
- `StoreRepository`, `CollectionRepository`, `CategoryRepository`.

Методы: `list(query)`, `getBySlug(slug, {includeUnavailable})`, `listByIds(ids, {includeUnavailable})`, `listSimilar(id, limit)`, `countByStore(scope)`, `countByStyle(scope)`, `getFacets(query, priceRanges)` (значения фильтров со счётчиками «без себя»: пол, категория, размеры по сеткам, цвета, стили, магазины, флажки, ценовые диапазоны). Справочник цветов — `ColorRepository`. Фото подставляются по соглашению `public/images/products/<slug>/N.jpg` (`server/product-images.ts`). Все методы **асинхронные**, даже у моков. Каталог (`list`) всегда отдаёт только доступные товары: `status = active` и хотя бы один размер в наличии. Поиск, фильтры, сортировка и пагинация описаны типом `ProductQuery` (`src/types/query.ts`).

Единственная точка подключения источника данных — `src/server/repositories/index.ts`.

### Как подключить PostgreSQL + Prisma

1. Установить `prisma` и `@prisma/client`, описать схему по типам из `src/types` (Store, Product, ProductVariant, StyleCollection, Category; связь «товар — подборка» многие-ко-многим; индексы по `storeId`, `status`, `price`, `createdAt`).
2. Положить `DATABASE_URL` в `.env.local` (шаблон в `.env.example`).
3. Создать `src/server/repositories/prisma/` и реализовать там `ProductRepository`, `StoreRepository`, `CollectionRepository`, `CategoryRepository`. Фильтры из `ProductQuery` переводятся в `where`, `orderBy`, `skip`, `take`. Полнотекстовый поиск: `pg_trgm` или `tsvector` вместо `stem()` из `mock/search.ts`.
4. В `src/server/repositories/index.ts` заменить пять строк `createMock…(…)` на Prisma-реализации.
5. Прогнать `src/server/repositories/repositories.test.ts`: набор проверок про доступность, фильтры и пагинацию должен проходить и на новой реализации (вынести общие тесты в контрактный набор, параметризованный фабрикой репозитория).
6. Удалить `src/data/mock` и правило ESLint про него, когда моки больше не нужны.

Страницы, компоненты и `features` при этом не меняются.

## Рендеринг и кеширование

Cache Components (`cacheComponents`) пока выключены: данные моковые, а ограничения на `Date.now()` и `searchParams` вне `Suspense` усложняют код без пользы. Включать вместе с базой данных (этап 6): решение и причины в [DECISIONS.md](./DECISIONS.md). Главная, каталог и карточка товара динамические (относительные даты считаются от текущего момента), `sitemap.xml` статический.

`/design` — dev-страница: в production `notFound()` отдаёт 404, маршрут закрыт в `robots.txt` и не попадает в `sitemap.xml`.

## Структура папок

```
src/
  app/
    (marketing)/   главная, /about, /privacy
    (catalog)/     /catalog, /product/[slug], /favorites
    (store)/       страница магазина (этап 3), позже кабинет (этап 7)
    design/        дизайн-кит, только dev
    api/           route handlers (сейчас /api/health)
    layout.tsx, globals.css, not-found.tsx, error.tsx, sitemap.ts, robots.ts, manifest.ts, opengraph-image.tsx, icon.png, apple-icon.png, favicon.ico (npm run icons)
  components/
    ui/            Button, Input, Select, Chip, Badge, Tabs, Dialog, Skeleton, EmptyState
    layout/        Header, Footer, Container, Section, MobileNav, NavLink, Wordmark
    catalog/       ProductCard, ProductGrid, ProductImage, PriceTag, SizePicker, FilterBar
    marketing/     блоки лендинга: Hero, HeroSearch, CollectionsGrid, HowItWorks, FreshSection, FreshnessBlock, ForStores, FaqSection, FinalCta
  features/        catalog, favorites, leads, landing, stores, tracking
  server/repositories/   интерфейсы + mock-реализации
  lib/             утилиты и их тесты
  config/          site, navigation, fonts
  content/         ru.ts
  types/           доменные типы
  data/mock/       моковые данные
scripts/           vitest.mjs (обёртка запуска тестов)
docs/              эта документация
```

## Тесты

- **Vitest** (окружение `node`, 346 тестов): `lib` (цена, даты, разбор строки поиска, телефон, URL-состояние, палитра), репозитории (поиск, фильтры, сортировки, пагинация, похожие, целостность моков), `features` (заявки, избранное, активные фильтры, SEO, нормализация поиска, ссылки магазина, JSON-LD), `server` (лимит, файл, Telegram). Запуск: `npm test` (через `scripts/vitest.mjs`, см. DECISIONS.md).
- **Playwright** (`e2e/`, 51 тест): главный сценарий «главная → поиск → каталог → карточка → избранное → страница избранного», ссылка «Уточнить наличие», заявка магазина (UI и API), мобильная шторка фильтров, 404/проданный/устаревший товар, отсутствие горизонтальной прокрутки, демо-режим. Идёт против production-сборки: `npm run e2e`.
- Компонентные тесты (jsdom) не добавлялись: логика вынесена в `lib`, `features`, `server`, а поведение интерфейса покрывает e2e.

## Скриншоты для проверки вёрстки

`scripts/shoot.mjs` снимает страницу целиком в эмулированном viewport и сообщает о горизонтальной прокрутке (см. шапку файла). Пример: `npm run build && npm start`, затем `node scripts/shoot.mjs http://localhost:3000/ 375 docs/screenshots/home-375.png 812`. PNG в `docs/screenshots/` не коммитятся (`.gitignore`).
