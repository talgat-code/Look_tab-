# LookTap

Платформа поиска одежды в магазинах Алматы: стиль, размер, бюджет, город. Покупка происходит напрямую у магазина.

**Статус:** этап 1 из 8 (фундамент): дизайн-система, слой данных, служебная страница `/design`. Лендинг, каталог и остальные страницы идут дальше, см. [docs/ROADMAP.md](docs/ROADMAP.md).

## Запуск

Нужны Node.js 20.9+ (проверено на 24) и npm.

```bash
npm install
cp .env.example .env.local   # при необходимости поправьте значения
npm run dev
```

Открыть <http://localhost:3000>. Витрина дизайн-системы: <http://localhost:3000/design> (только в режиме разработки; в production отдаёт 404).

Сборке нужен интернет: `next/font` скачивает шрифты Google на этапе `build` и дальше отдаёт их с вашего домена.

## Команды

| Команда                | Что делает                                               |
| ---------------------- | -------------------------------------------------------- |
| `npm run dev`          | сервер разработки                                        |
| `npm run build`        | production-сборка                                        |
| `npm start`            | запуск собранного приложения                             |
| `npm run lint`         | ESLint (включая правила слоёв и запрет хардкода текстов) |
| `npm run typecheck`    | `next typegen` + `tsc --noEmit`                          |
| `npm test`             | Vitest                                                   |
| `npm run test:watch`   | Vitest в режиме наблюдения                               |
| `npm run format`       | Prettier (запись)                                        |
| `npm run format:check` | Prettier (проверка)                                      |

Перед коммитом: `npm run lint && npm run typecheck && npm test && npm run build`.

> **Windows.** Тесты запускайте через `npm test`, а не `npx vitest`. Терминал со строчной буквой диска (`c:\…`) ломает голый Vitest; обёртка `scripts/vitest.mjs` это исправляет. Подробности: [docs/DECISIONS.md](docs/DECISIONS.md).

## Структура

```
src/
  app/          страницы и маршруты ((marketing), (catalog), (store), design, api)
  components/   ui, layout, catalog, marketing
  features/     доменная логика: catalog, stores, favorites, tracking
  server/       репозитории (интерфейсы + mock-реализации)
  lib/          утилиты: cn, formatPrice, даты, url-state, product
  config/       site, navigation, fonts
  content/      все тексты интерфейса (ru.ts)
  types/        доменные типы
  data/mock/    моковые данные: 3 магазина, 8 подборок, 24 товара
docs/           PRODUCT, ARCHITECTURE, DESIGN, DECISIONS, ROADMAP
CLAUDE.md       правила для работы агента над проектом
```

Слои: `app → components / features → server / lib → types`. Данные берутся только через репозитории, тексты только из `content/`. Подробности и подключение PostgreSQL + Prisma: [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md).

## Документация

- [docs/PRODUCT.md](docs/PRODUCT.md): что за продукт и для кого
- [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md): слои, правила импортов, замена источника данных
- [docs/DESIGN.md](docs/DESIGN.md): токены, типографика, компоненты, что запрещено
- [docs/DECISIONS.md](docs/DECISIONS.md): журнал решений
- [docs/ROADMAP.md](docs/ROADMAP.md): этапы 1–8
- [CLAUDE.md](CLAUDE.md): правила для агента

## Переменные окружения

См. [.env.example](.env.example): `NEXT_PUBLIC_SITE_URL` (canonical, Open Graph, sitemap). `DATABASE_URL` понадобится на этапе 6.
