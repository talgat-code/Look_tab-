# Архитектура

## Стек

Next.js 16 (App Router), React 19, TypeScript (strict), Tailwind CSS 4, Radix UI (только Dialog и Tabs), lucide-react, Supabase (Postgres + RLS, Auth, Storage) через `@supabase/ssr`, zod, Vitest, PGlite (Postgres в тестах), Playwright. Подробные версии и причины выбора: [DECISIONS.md](./DECISIONS.md).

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
mock (data/mock)  или  SQL (server/repositories/sql → RpcClient → функции Postgres в Supabase)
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

### Вход, профиль, кабинет

```
proxy.ts: nonce + CSP → refreshSession (cookie) → без входа /dashboard, /admin → /login?next=…
/login  LoginForm → requestCode (лимиты, signInWithOtp) → verifyCode (verifyOtp) → redirect(safeNextPath)
/profile  getCurrentProfile → ProfileForm / AvatarEditor (Server Actions) · AccountSync в layout
/dashboard  getDashboard → нет магазина: RegisterStoreForm · есть: товары, фото, статистика, настройки
/admin  require_admin в базе → AdminPanel (магазины, заявки, модерация товаров)
```

`AccountSync` при первом входе сливает избранное и «мой размер» из localStorage с сервером, дальше шлёт только разницу в `PATCH /api/account`. Server Action: zod → `getSession`/`getDashboard` (вход и членство) → функция в базе (RLS) → `revalidatePath`.

### События

`track()` (`features/tracking/client.ts`) копит события и отправляет `sendBeacon` в `POST /api/events` (просмотры товара и магазина, клики по контактам, добавление в избранное). На сервере zod → лимит → `insertEvents`; кабинет показывает агрегат `store_stats_daily`.

## API (route handlers)

| Метод и путь                | Назначение                                                    | Ответ                                                              |
| --------------------------- | ------------------------------------------------------------- | ------------------------------------------------------------------ |
| `POST /api/leads`           | заявка магазина                                               | 200 `{ok:true}` · 400 `{errors}` · 413 · 429 + `Retry-After` · 500 |
| `GET /api/products?ids=a,b` | состояние сохранённых товаров (избранное), до 100 id          | `{items: FavoriteEntry[]}` · 400 при странных id                   |
| `GET /api/catalog/count?…`  | сколько вещей подходит под фильтры (параметры как у каталога) | `{total: number}`                                                  |
| `POST /api/events`          | пачка событий (до 20)                                         | 204 · 400 · 413 · 429                                              |
| `GET, PATCH /api/account`   | профиль и избранное вошедшего пользователя; PATCH — разница   | `{user, mySizes, favorites}` · 401 · 403 при чужом Origin · 400    |
| `GET /api/health`           | проверка живости и источник данных                            | `{status:"ok", data:"supabase" \| "mock"}`                         |

Все `/api/` закрыты в `robots.txt`.

## Репозитории

Интерфейсы в `src/server/repositories/types.ts`:

- `ProductRepository` (методы ниже);
- `StoreRepository`, `CollectionRepository`, `CategoryRepository`.

Методы: `list(query)`, `getBySlug(slug, {includeUnavailable})`, `listByIds(ids, {includeUnavailable})`, `listSimilar(id, limit)`, `countByStore(scope)`, `countByStyle(scope)`, `getFacets(query, priceRanges)` (значения фильтров со счётчиками «без себя»: пол, категория, размеры по сеткам, цвета, стили, магазины, флажки, ценовые диапазоны). Справочник цветов — `ColorRepository`. Фото подставляются по соглашению `public/images/products/<slug>/N.jpg` (`server/product-images.ts`). Все методы **асинхронные**, даже у моков. Каталог (`list`) всегда отдаёт только доступные товары: `status = active` и хотя бы один размер в наличии. Поиск, фильтры, сортировка и пагинация описаны типом `ProductQuery` (`src/types/query.ts`).

Единственная точка подключения источника данных — `src/server/repositories/index.ts`.

### Supabase

`index.ts` выбирает реализацию: есть `NEXT_PUBLIC_SUPABASE_URL` и `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` — SQL-репозитории, нет — моки (`dataSource` отдаёт `/api/health`). SQL-слой зовёт только функции Postgres (`catalog_search`, `catalog_facets`, `product_by_slug` и т. д.) через интерфейс `RpcClient`; в приложении это PostgREST `.rpc()`, в тестах — PGlite с теми же миграциями (`src/server/supabase/testing`). Поэтому контрактные тесты одинаковы для моков и SQL.

```
src/server/supabase/
  env.ts            переменные, storagePublicUrl
  clients.ts        publicClient (гость, anon) и userClient (cookie сессии)
  admin.ts          server-only, клиент с секретным ключом (обходит RLS)
  proxy-session.ts  продление сессии в proxy.ts (без cookie sb- — без запроса в сеть)
  session.ts        currentUserId()
  writes.ts         server-only, секретный ключ: заявки, события, лимиты (adminRpc, hashKey)
src/server/account/     createAccountApi(rpc): профиль, избранное, недавние; getSession()
src/server/dashboard/   createDashboardApi(rpc): магазин, товары, фото, статистика, админка; getDashboard()
src/server/security/    buildCsp, createNonce, SECURITY_HEADERS
supabase/migrations/    схема, каталог, storage, API чтения, аккаунт, кабинет
```

Права: RLS на всех таблицах. Функции покупателя и магазина — `SECURITY INVOKER` (работают под правами вызывающего), `register_store` и админские — `SECURITY DEFINER` с проверкой внутри. Писать в `leads`, `events`, `rate_limits` может только `service_role` (секретный ключ на сервере).

## Рендеринг и кеширование

Cache Components (`cacheComponents`) выключены. Все страницы динамические: корневой layout вызывает `await connection()`, потому что CSP-nonce должен быть новым в каждом ответе (и относительные даты считаются от текущего момента). Причины: [DECISIONS.md](./DECISIONS.md). На маршрутах, где бывает 404, нет `loading.tsx`: иначе ответ уходил бы с кодом 200.

`/design` — dev-страница: в production `notFound()` отдаёт 404, маршрут закрыт в `robots.txt` и не попадает в `sitemap.xml`.

## Структура папок

```
src/
  app/
    (marketing)/   главная, /about, /privacy
    (catalog)/     /catalog, /product/[slug], /favorites
    (store)/       /stores, /stores/[slug]
    (account)/     /login, /profile
    (dashboard)/   /dashboard (товары, фото, настройки), /admin
    design/        дизайн-кит, только dev
    api/           route handlers: leads, events, account, products, catalog/count, health
    layout.tsx, globals.css, not-found.tsx, error.tsx, sitemap.ts, robots.ts, manifest.ts, opengraph-image.tsx, icon.png, apple-icon.png, favicon.ico (npm run icons)
  components/
    ui/            Button, Input, Select, Chip, Badge, Tabs, Dialog, Skeleton, EmptyState
    layout/        Header, Footer, BottomNav, CityPicker, Container, Section, SectionHeading, NavLink, Wordmark
    catalog/       ProductCard, ProductGrid, ProductImage, PriceTag, SizePicker, FilterBar
    marketing/     блоки главной: PromoBanner, ForStores, FaqSection
    dashboard/     StatsChart
  features/        catalog, favorites, leads, stores, tracking, auth, account, dashboard, admin, media, share
  server/          repositories (mock + sql), supabase, account, dashboard, security, лимиты
  proxy.ts         nonce, CSP, сессия, защита /dashboard и /admin
  lib/             утилиты и их тесты
  config/          site, navigation, fonts
  content/         ru.ts
  types/           доменные типы
  data/mock/       моковые данные
scripts/           vitest.mjs, db-seed.mjs, db-bundle.mjs, e2e-supabase.mjs, generate-icons.mjs, shoot.mjs
supabase/          migrations/, seed.sql, config.toml
docs/              эта документация
```

## Тесты

- **Vitest** (`npm test`, через `scripts/vitest.mjs`): `lib`, zod-схемы, `features` (заявки, события, избранное и его синхронизация, сжатие и проверка фото), `server` (лимиты, CSP, Origin, адреса входа). База — на **PGlite** с настоящими миграциями и сидом: RLS (аноним, покупатель, участник чужого магазина, админ), контрактные тесты репозиториев (одни и те же на моках и SQL, паритет счётчиков), API аккаунта и кабинета.
- **Playwright** (`npm run e2e`, desktop 1280 px и Pixel 7, не больше 2 воркеров): главный сценарий каталога и избранного, заявка, шторка фильтров, 404 и проданный товар, гостевые сценарии входа, заголовки безопасности и отсутствие нарушений CSP.
- **Сквозной сценарий с Supabase** (`npm run e2e:supabase`, нужны ключи): вход по коду и профиль, перенос гостевого избранного в аккаунт, регистрация магазина, товар, распроданный размер, одобрение админом и товар в каталоге. Тестовых пользователей и магазин скрипт удаляет за собой.
- Компонентные тесты (jsdom) не добавлялись: логика вынесена в `lib`, `features`, `server`, а поведение интерфейса покрывает e2e.

## Скриншоты для проверки вёрстки

`scripts/shoot.mjs` снимает страницу целиком в эмулированном viewport и сообщает о горизонтальной прокрутке (см. шапку файла). Пример: `npm run build && npm start`, затем `node scripts/shoot.mjs http://localhost:3000/ 375 docs/screenshots/home-375.png 812`. PNG в `docs/screenshots/` не коммитятся (`.gitignore`).
