@AGENTS.md

# LookTab

Платформа поиска одежды в местных магазинах (старт: Алматы). Покупатель задаёт стиль, размер, бюджет и город и видит подходящие вещи из разных бутиков: фото, цену, размеры, магазин, адрес, способ связи. Покупка идёт напрямую у магазина. Интерфейс на русском, валюта тенге (₸), аудитория в основном на телефонах. Главный принцип продукта — **актуальность данных**: показываем дату обновления, проданное и отсутствующие размеры убираем. Подробно: `docs/PRODUCT.md`.

Текущий этап и планы: `docs/ROADMAP.md`. Принятые решения и их причины: `docs/DECISIONS.md`.

## Стек

Next.js 16 (App Router), React 19, TypeScript strict, Tailwind CSS 4 (токены через `@theme` в `src/app/globals.css`), Radix UI только для Dialog и Tabs, lucide-react, Vitest, Playwright, ESLint, Prettier, zod. Данные из Supabase (Postgres + RLS, Auth, Storage через `@supabase/ssr`) за слоем репозиториев; без ключей — типизированные моки.

Next 16 отличается от версий, которые вы помните. Перед работой с API фреймворка читайте `node_modules/next/dist/docs/`, а не пишите по памяти. Версии пакетов сверяйте с npm.

## Структура

```
src/app          страницы: (marketing), (catalog), (store), (account), (dashboard), design (только dev), api, layout, SEO-файлы
src/components   ui/ layout/ catalog/ marketing/: презентационные компоненты
src/features     доменная логика и клиентские острова: catalog, favorites, leads, stores, tracking, auth, account, dashboard, admin, media, share
src/server       repositories (интерфейсы, mock и sql), supabase (клиенты, сессия, server-only записи), account, dashboard, security (CSP)
src/proxy.ts     nonce + CSP, продление сессии, защита /dashboard и /admin
supabase/        migrations/, seed.sql (генерируется: npm run db:seed)
src/lib          чистые утилиты (cn, formatPrice, даты, url-state, product, palette)
src/config       site.ts, navigation.ts, fonts.ts
src/content      ru.ts + landing, catalog, stores, leads, pages: все тексты интерфейса
src/types        доменные типы
src/data/mock    моковые данные
docs/            документация проекта
```

## Правила импортов

`app → features → components → lib → types` и `features → server → lib → types`. Импортируем только вниз.

- `src/data/mock` читает **только** `src/server`. Всё остальное получает данные через репозитории (`@/server/repositories`).
- `components` **не** импортируют `server`, `features` и `app`: данные приходят пропсами, клиентские кнопки (избранное и т. п.) слотами из страницы или `features` (`Header.favorites`, `ProductCard.action`). `features` могут использовать `components`.
- `lib` и `types` не знают про UI и сервер.
- Правила проверяет ESLint. Если lint ругается на импорт, меняйте архитектуру, а не правило.

## Тексты

Все русские строки интерфейса живут в `src/content/ru.ts`. В `.tsx` под `src/app` и `src/components` кириллица запрещена (ESLint). Слова вроде «сегодня» и «3 дня назад» даёт `Intl` (`lib/format-date.ts`). Цены форматирует только `formatPrice` (`20 000 ₸`, неразрывные пробелы).

## Правила дизайна

Полная система: `docs/DESIGN.md`. Живая витрина: `npm run dev` → `/design`. Коротко:

- Эталон — мокап `docs/design/mockup.png`. Кремовый фон `paper`, белые карточки `surface`, тёмно-зелёный `brand` (с логотипа) для действий и выбора; красный `sale` только для скидок, `danger` только для ошибок и устаревших данных.
- Одна гарнитура — Onest (с кириллицей и ₸).
- Скругления 8–16px, кнопки и чипы-пилюли; тени только `shadow-card`, `shadow-raised`, `shadow-bar`. Сетка 12 колонок (`grid-page`). На телефоне нижняя навигация (`BottomNav`).
- Используем только токены из `globals.css`. Произвольные значения (`text-[13px]`, `bg-[#fff]`) не пишем; неиспользуемые пространства имён Tailwind сброшены.
- Mobile-first: сначала 375px. Зоны нажатия не меньше 44px. Видимый фокус, семантика, контраст AA.
- Движение 150–250 мс, ease-out, с учётом `prefers-reduced-motion`.

**Запрещено:** фиолетово-синие градиенты, glassmorphism, свечения, плавающие блюр-пятна, тени кроме трёх токенов, второй акцентный цвет; эмодзи вместо иконок (иконки только `lucide-react`); шаблон «три карточки с иконкой и заголовком»; стоковые формулировки («Революционная платформа», «Откройте для себя»); внешние ссылки на изображения.

## Команды

```bash
npm run dev          # разработка, http://localhost:3000, дизайн-кит на /design
npm run lint         # ESLint
npm run typecheck    # next typegen + tsc --noEmit
npm test             # Vitest (через scripts/vitest.mjs)
npm run build        # production-сборка
npm run format       # Prettier
npm run icons        # логотип, favicon, иконки PWA из brand/logo-source.png
npm run db:seed      # пересобрать supabase/seed.sql из моков
npm run db:bundle    # миграции + сид одним файлом supabase/bundle.sql (для SQL Editor)
npm run e2e:supabase # сквозной сценарий на настоящем Supabase (ключи в .env.local)
```

**Перед завершением любой задачи** выполните `npm run lint`, `npm run typecheck`, `npm test`, `npm run build`: всё должно проходить без ошибок и предупреждений. Если меняли интерфейс, проверьте `/design` и страницу на 375, 768 и 1440px.

Если трогали интерфейс или маршруты, прогоните ещё `npm run e2e` (Playwright, сам собирает и запускает сайт; один раз `npx playwright install chromium-headless-shell`; локально максимум 2 браузера).

Тесты запускайте только через `npm test`: на Windows голый `npx vitest` в терминале со строчной буквой диска (`c:\…`) падает (см. `docs/DECISIONS.md`).

## Соглашения этапа 2

- **Адреса:** товар `/product/[slug]`, подборка `/catalog?style=<slug>` (`routes` в `config/navigation.ts`, ссылки только оттуда). Параметры каталога: `q, city, size, priceMin, priceMax, style, sale, last, new, sort, page` (`lib/url-state.ts`). Состояние фильтров живёт в URL.
- **Демо-данные:** пока данные из моков, `isDemoData` (`NEXT_PUBLIC_DEMO_DATA`, выключается только `false`) даёт пометку «Демо-данные» на карточках и в подвале, а каталог и карточки `noindex` и вне sitemap (`indexCatalogPages`). Новая страница с данными каталога обязана учитывать этот флаг.
- **Честность контента:** без выдуманных цифр, отзывов, логотипов партнёров. Контакты проекта в `config/site.ts` — заглушки с TODO.
- **Динамические страницы:** где есть относительные даты («обновлено вчера»), страница динамическая (`connection()`), иначе дата «замерзает» на сборке.
- **Заявки:** `POST /api/leads` → `features/leads/process-lead.ts` (честная схема zod одна на клиент и сервер). С секретным ключом — таблица `leads`, без него `data/leads.jsonl` (только dev).
- **Избранное:** `localStorage` через `useSyncExternalStore` (`features/favorites`); после входа `AccountSync` один раз сливает его с сервером, дальше сервер главный.
- **Фото:** в Supabase — Storage `product-images/<store>/<product>/…webp` (сжимает браузер, `features/media`); в демо — `public/images/products/<slug>/1.jpg…`; нет файлов — плейсхолдер.
- **Заголовки в сетках:** `headingLevel={2}`, если над сеткой только h1.
- **Числа с валютой в текстах** — с неразрывными пробелами (` `).
- **Не ослабляйте текст прозрачностью** (`text-muted/80`): контраст падает ниже 4.5:1.

## Соглашения Supabase

- **Секреты:** `SUPABASE_SECRET_KEY` только в модулях с `import "server-only"` (`server/supabase/admin.ts`, `writes.ts`), без префикса `NEXT_PUBLIC_`. Значения из `.env.local` не читать и не выводить. Репозиторий публичный.
- **Права в базе:** каждая таблица под RLS. Новая операция = функция Postgres в новой миграции (`supabase/migrations/<дата>_<имя>.sql`, старые не править) + метод в `RpcClient`-API + тест на PGlite (RLS: кто может и кто нет). `SECURITY DEFINER` только с проверкой роли внутри и `search_path = ''`.
- **Server Action:** zod → `getSession()`/`getDashboard()` → функция в базе → `revalidatePath`. Ошибки пользователю — тексты из `content/`.
- **Динамика:** корневой layout вызывает `connection()` ради CSP-nonce. На маршрутах с `notFound()` не добавляйте `loading.tsx`: ответ станет 200.

## Как работать

- Данные только через репозитории. Новый источник данных или новый запрос = метод в интерфейсе `src/server/repositories/types.ts` + реализация + тест.
- Новый компонент: токены, тексты в `content/`, состояния показаны в `/design`.
- Существенное решение (технология, правило, отклонение от задания) записывайте в `docs/DECISIONS.md`; менялись правила архитектуры, дизайна или планы — обновите `ARCHITECTURE.md`, `DESIGN.md`, `ROADMAP.md`. Документы должны оставаться актуальными.
- Не добавляйте зависимости «на будущее». Не вводите внешние изображения и шрифты по ссылке.
- Коммиты в стиле conventional commits (`feat:`, `fix:`, `chore:`, `docs:`, `test:`).
