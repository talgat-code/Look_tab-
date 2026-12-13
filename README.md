# LookTab

Платформа поиска одежды в магазинах Алматы: стиль, размер, бюджет, город. Покупка происходит напрямую у магазина.

**Статус:** каталог, карточка товара, магазины и избранное работают на Supabase (Postgres + RLS) или, без ключей, на демо-данных. Вход по коду из письма, профиль с синхронизацией избранного, регистрация магазина, кабинет с товарами и фото, админка. Планы: [docs/ROADMAP.md](docs/ROADMAP.md).

## Запуск

Нужны Node.js 20.9+ (проверено на 24) и npm.

```bash
npm install
cp .env.example .env.local   # при необходимости поправьте значения
npm run dev
```

Открыть <http://localhost:3000>. Витрина дизайн-системы: <http://localhost:3000/design> (только в режиме разработки, в production 404).

Сборке нужен интернет: `next/font` скачивает шрифты Google на этапе `build` и дальше отдаёт их с вашего домена.

## Команды

| Команда                   | Что делает                                                       |
| ------------------------- | ---------------------------------------------------------------- |
| `npm run dev`             | сервер разработки                                                |
| `npm run build`           | production-сборка                                                |
| `npm start`               | запуск собранного приложения                                     |
| `npm run lint`            | ESLint (слои, запрет хардкода текстов и импорта моков)           |
| `npm run typecheck`       | `next typegen` + `tsc --noEmit`                                  |
| `npm test`                | Vitest (unit-тесты)                                              |
| `npm run e2e`             | Playwright smoke-тесты (сами собирают и запускают сайт)          |
| `npm run e2e:supabase`    | сквозной сценарий на настоящем Supabase (нужны ключи)            |
| `npm run db:bundle`       | собрать миграции и сид в `supabase/bundle.sql`                   |
| `npm run db:seed`         | пересобрать `supabase/seed.sql` из моков                         |
| `npm run db:sync-catalog` | перенести настоящий каталог в рабочий Supabase, скрыть демо-вещи |
| `npm run format`          | Prettier (запись)                                                |
| `npm run format:check`    | Prettier (проверка)                                              |

Перед коммитом: `npm run lint && npm run typecheck && npm test && npm run build`, а при изменениях интерфейса ещё `npm run e2e`.

> **Windows.** Unit-тесты запускайте через `npm test`, а не `npx vitest`: терминал со строчной буквой диска (`c:\…`) ломает голый Vitest, обёртка `scripts/vitest.mjs` это исправляет ([DECISIONS.md](docs/DECISIONS.md)).

### E2E (Playwright)

`npm run e2e` собирает сайт, запускает его на порту 3100 и прогоняет сценарии на десктопе (1280 px) и мобильном профиле (Pixel 7). Заявки принимаются в режиме `LEADS_DRY_RUN`: файл и Telegram не затрагиваются.

- Один раз: `npx playwright install chromium-headless-shell` (на всех системах).
- Другой браузер: переменная `PW_CHANNEL` (например, `chrome` или `msedge`).

### Lighthouse

Зависимость не добавлена, запуск разовый (сначала `npm run build && npm start`):

```bash
npx lighthouse http://localhost:3000/ --only-categories=performance,accessibility,seo,best-practices --view
```

Результаты этапа 2 и их разбор: [docs/DECISIONS.md](docs/DECISIONS.md).

## Подключение Supabase

Без ключей сайт работает на моках: каталог, избранное в браузере, вход и кабинет выключены. С ключами данные, вход, кабинет и админка идут через Supabase.

1. **Ключи.** Панель Supabase → Project Settings → API Keys. В `.env.local` (и в Vercel → Settings → Environment Variables):
   - `NEXT_PUBLIC_SUPABASE_URL` — адрес проекта `https://<ref>.supabase.co`;
   - `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` — публичный ключ `sb_publishable_…`;
   - `SUPABASE_SECRET_KEY` — секретный ключ `sb_secret_…`, только сервер, без префикса `NEXT_PUBLIC_`.
2. **База.** Либо `npm run db:bundle` и вставить `supabase/bundle.sql` целиком в SQL Editor → Run (один раз, на пустой проект), либо CLI:
   ```bash
   npx supabase login
   npx supabase link --project-ref <ref>
   npx supabase db push --include-seed
   ```
   Миграции создают таблицы, RLS, функции и бакеты Storage (`product-images` для фото и логотипов, `avatars`).
3. **Вход по коду.** Authentication → Sign In / Providers → Email: включён, Confirm email выключен. Authentication → Emails → шаблон Magic Link: в тексте письма `{{ .Token }}` (код, а не ссылка). Для писем не только себе нужен свой SMTP (Authentication → Emails → SMTP Settings): встроенный отправляет только участникам команды и с жёстким лимитом.
4. **Адреса.** Authentication → URL Configuration: Site URL — адрес на Vercel, Redirect URLs — `http://localhost:3000/**` и `https://<домен>/**`.
5. **Администратор.** После первого входа в SQL Editor:
   ```sql
   update public.profiles set role = 'admin'
   where id = (select id from auth.users where email = 'you@example.com');
   ```
6. Когда данные настоящие: `NEXT_PUBLIC_DEMO_DATA=false` и новая сборка.

Проверка: `GET /api/health` отвечает `{"status":"ok","data":"supabase"}`. Сквозной тест на настоящем проекте (создаёт и удаляет тестовых пользователей и магазин): `npm run e2e:supabase`.

## Переменные окружения

См. [.env.example](.env.example).

| Переменная                                                         | Назначение                                                                                                 |
| ------------------------------------------------------------------ | ---------------------------------------------------------------------------------------------------------- |
| `NEXT_PUBLIC_SITE_URL`                                             | canonical, Open Graph, sitemap                                                                             |
| `NEXT_PUBLIC_DEMO_DATA`                                            | пометка «Демо-данные» и закрытие каталога от индексации. По умолчанию включено; выключается только `false` |
| `TELEGRAM_BOT_TOKEN`, `TELEGRAM_CHAT_ID`                           | уведомления о заявках магазинов в Telegram (нужны оба)                                                     |
| `LEADS_DRY_RUN`                                                    | `true`: принимать заявки и ничего не записывать (тесты)                                                    |
| `LEADS_RATE_LIMIT_MAX`                                             | заявок с одного IP за 10 минут, по умолчанию 5                                                             |
| `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | Supabase: данные, вход, кабинет. Без них моки                                                              |
| `SUPABASE_SECRET_KEY`                                              | только сервер: заявки, события, лимиты, сид. Никогда в браузер и git                                       |

### Демо-режим

Пока данные берутся из моков (`src/data/mock`), сайт это сообщает: пометка «Демо-данные» на карточках и в подвале, `noindex` на каталоге и карточках, в sitemap только главная, «О проекте» и политика.

- **Выключить** (когда подключены настоящие данные): `NEXT_PUBLIC_DEMO_DATA=false` и новая сборка. Пометки исчезнут, каталог, 8 подборок и товары попадут в sitemap и индекс.
- После выключения обновите абзац про демонстрационные данные на странице «О проекте» (`src/content/pages.ts`).

### Заявки магазинов

Форма на главной (`#for-stores`) отправляет заявку в `POST /api/leads`. Сервер проверяет данные (zod), отсекает ботов (скрытое поле) и ограничивает частоту по IP, затем:

1. с `SUPABASE_SECRET_KEY` пишет в таблицу `leads` (видна в `/admin`), без него — в `data/leads.jsonl` (папка вне git, только dev);
2. если заданы `TELEGRAM_BOT_TOKEN` и `TELEGRAM_CHAT_ID`, отправляет уведомление в Telegram.

Лимит запросов хранится в таблице `rate_limits` (ключ — HMAC от IP), без базы — в памяти процесса.

## Фото товаров

С Supabase магазин загружает фото в кабинете: браузер обрезает их до 4:5, сжимает в WebP (EXIF и геометка удаляются), сервер проверяет формат и размер, файлы лежат в Storage `product-images/<store>/<product>/`.

Без Supabase (демо) фото кладутся в папки по slug товара, перезапуск не нужен (в dev подхватываются сразу, в production после перезапуска):

```
public/images/products/<slug>/1.jpg
public/images/products/<slug>/2.jpg
public/images/products/hudi-bazovoe-futer/1.jpg   ← пример
```

- Форматы: `jpg`, `jpeg`, `png`, `webp`, `avif`. Порядок по номеру в имени файла.
- Соотношение сторон 4:5 (например, 1200×1500).
- Нет папки или файлов: показывается плейсхолдер с подписью.
- Список slug: `src/data/mock/products.ts` (поле `slug`) или адрес страницы товара `/product/<slug>`.
- Внешние ссылки на изображения не используются.

## Структура

```
src/
  app/          страницы и маршруты ((marketing), (catalog), (store), (account), (dashboard), design, api)
  components/   ui, layout, catalog, marketing: презентационные компоненты
  features/     доменная логика и клиентские острова: catalog, favorites, leads, stores, tracking, auth, account, dashboard, admin, media
  server/       репозитории (mock и SQL), supabase, account, dashboard, security (CSP), лимиты
  lib/          утилиты: cn, formatPrice, даты, url-state, search-query, phone, product, plural
  config/       site, navigation, fonts
  content/      все тексты интерфейса (ru.ts + landing, catalog, leads, pages)
  types/        доменные типы
  data/mock/    моковые данные: 3 магазина, 8 подборок, 24 товара
e2e/            Playwright: smoke, безопасность, сквозной сценарий с Supabase
supabase/       миграции, сид, config.toml
docs/           PRODUCT, ARCHITECTURE, DESIGN, DECISIONS, ROADMAP, screenshots
CLAUDE.md       правила для работы агента над проектом
```

Слои: `app → components / features → server / lib → types`. Данные только через репозитории, тексты только из `content/`. Подробности: [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md).

## Документация

- [docs/PRODUCT.md](docs/PRODUCT.md): что за продукт и для кого
- [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md): слои, потоки данных, API, замена источника данных
- [docs/DESIGN.md](docs/DESIGN.md): токены, типографика, компоненты, паттерны, что запрещено
- [docs/DECISIONS.md](docs/DECISIONS.md): журнал решений, результаты Lighthouse, что не проверено
- [docs/ROADMAP.md](docs/ROADMAP.md): этапы 1–8
- [CLAUDE.md](CLAUDE.md): правила для агента
- `docs/screenshots/`: скриншоты главной, каталога, карточки и избранного на 375, 768 и 1440 px (PNG в git не попадают, получаются заново: см. ARCHITECTURE)
