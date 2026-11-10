# Архитектура

## Стек

Next.js 16 (App Router), React 19, TypeScript (strict), Tailwind CSS 4, Radix UI (только Dialog и Tabs), lucide-react, Vitest. Подробные версии и причины выбора: [DECISIONS.md](./DECISIONS.md).

## Слои и правила импортов

```
app  →  components / features  →  server / lib  →  types
```

Импортировать можно только «вниз» по стрелке. Листовые модули `content`, `config` и `data/mock` не зависят от слоёв выше и доступны там, где это явно разрешено ниже.

| Слой             | Что здесь                                                       | Может импортировать                           | Нельзя                               |
| ---------------- | --------------------------------------------------------------- | --------------------------------------------- | ------------------------------------ |
| `src/app`        | страницы, layout, route handlers, SEO-файлы                     | всё ниже                                      | `data/mock` напрямую                 |
| `src/features`   | доменная логика: каталог, магазины, избранное, учёт             | `server`, `lib`, `types`, `content`, `config` | `app`, `data/mock`                   |
| `src/components` | презентационные компоненты (ui, layout, catalog, marketing)     | `lib`, `types`, `content`, `config`           | `app`, `server`, `data/mock`         |
| `src/server`     | интерфейсы и реализации доступа к данным                        | `lib`, `types`, `data/mock`                   | `app`, `components`, `features`      |
| `src/lib`        | чистые утилиты: `cn`, `formatPrice`, даты, `url-state`, палитра | `types`                                       | всё остальное                        |
| `src/types`      | доменные типы                                                   | ничего                                        | всё                                  |
| `src/content`    | все тексты интерфейса (`ru.ts`)                                 | ничего                                        | —                                    |
| `src/config`     | `site.ts`, `navigation.ts`, `fonts.ts`                          | `types`                                       | —                                    |
| `src/data/mock`  | моковые данные                                                  | `types`                                       | читать может **только** `src/server` |

Правила проверяет ESLint (`eslint.config.mjs`), а не договорённость на словах:

- `data/mock` недоступен нигде, кроме `server`;
- `components` не импортируют `server` и `app`: данные приходят **пропсами**, их загружает страница или `features`;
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

Фильтры живут в URL: `lib/url-state.ts` переводит `?size=L&max=18000&sale=1` в `ProductQuery` и обратно, битые значения отбрасываются. Каталог можно открыть по ссылке, поделиться ей и индексировать.

## Репозитории

Интерфейсы в `src/server/repositories/types.ts`:

- `ProductRepository`: `list(query)`, `getBySlug`, `listByIds`, `getFacets`;
- `StoreRepository`, `CollectionRepository`, `CategoryRepository`.

Все методы **асинхронные**, даже у моков. Каталог (`list`) всегда отдаёт только доступные товары: `status = active` и хотя бы один размер в наличии. Поиск, фильтры, сортировка и пагинация описаны типом `ProductQuery` (`src/types/query.ts`).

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

Cache Components (`cacheComponents`) пока выключены: данные моковые, а ограничения на `Date.now()` и `searchParams` вне `Suspense` усложняют код без пользы. Включать вместе с базой данных (этап 6): решение и причины в [DECISIONS.md](./DECISIONS.md).

`/design` — dev-страница: в production `notFound()` отдаёт 404, маршрут закрыт в `robots.txt` и не попадает в `sitemap.xml`.

## Структура папок

```
src/
  app/
    (marketing)/   лендинг и статические страницы
    (catalog)/     каталог, карточка товара, подборки (этапы 3–4)
    (store)/       страница магазина, позже кабинет (этапы 4, 7)
    design/        дизайн-кит, только dev
    api/           route handlers (сейчас /api/health)
    layout.tsx, globals.css, not-found.tsx, error.tsx, sitemap.ts, robots.ts, icon.svg, opengraph-image.tsx
  components/
    ui/            Button, Input, Select, Chip, Badge, Tabs, Dialog, Skeleton, EmptyState
    layout/        Header, Footer, Container, Section, MobileNav, NavLink, Wordmark
    catalog/       ProductCard, ProductGrid, ProductImage, PriceTag, SizePicker, FilterBar
    marketing/     блоки лендинга (пока пусто)
  features/        catalog, stores, favorites, tracking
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

Vitest, окружение `node`. Покрыты: `lib` (цена, даты, товарные хелперы, URL-состояние, `cn`, палитра и контраст), слой репозиториев (поиск, фильтры, сортировка, пагинация, целостность моков), `features`. Компонентные тесты (jsdom + Testing Library) не добавлялись: на этапе 1 это зависимости «на будущее». Запуск: `npm test` (через `scripts/vitest.mjs`, см. DECISIONS.md).
