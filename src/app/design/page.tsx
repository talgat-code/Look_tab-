import { MapPin } from "lucide-react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ProductGrid, ProductGridSkeleton } from "@/components/catalog/ProductGrid";
import { StatsChart } from "@/components/dashboard/StatsChart";
import { Footer } from "@/components/layout/Footer";
import { Header } from "@/components/layout/Header";
import { Section } from "@/components/layout/Section";
import { Badge } from "@/components/ui/Badge";
import { Button, ButtonLink } from "@/components/ui/Button";
import { EmptyState } from "@/components/ui/EmptyState";
import { Input } from "@/components/ui/Input";
import { Select } from "@/components/ui/Select";
import { Container } from "@/components/layout/Container";
import { navItems, routes } from "@/config/navigation";
import { cities, getCity, isDev, siteConfig } from "@/config/site";
import { ru } from "@/content/ru";
import { cn } from "@/lib/cn";
import { AA_TEXT, AA_UI, colorOf, contrastRatio, palette, type PaletteToken } from "@/lib/palette";
import {
  collectionRepository,
  productRepository,
  storeGallery,
  storeRepository,
} from "@/server/repositories";
import { ProductRail } from "@/components/catalog/ProductRail";
import { StoreCard } from "@/components/catalog/StoreCard";
import { WeeklyDeals } from "@/components/marketing/WeeklyDeals";
import { getDiscountPercent } from "@/lib/product";
import { Breadcrumbs } from "@/components/ui/Breadcrumbs";
import { Notice } from "@/components/ui/Notice";
import { Pagination } from "@/components/ui/Pagination";
import { PRICE_RANGES, priceRangeOptions } from "@/features/catalog/price-ranges";
import { FavoriteButton } from "@/features/favorites/FavoriteButton";
import {
  AccordionDemo,
  CheckboxDemo,
  ChipsDemo,
  DialogDemo,
  FilterDemo,
  TabsDemo,
} from "./_parts/interactive";

/** Пример для витрины: просмотры и переходы за 14 дней. */
const STATS_SAMPLE: readonly [number, number][] = [
  [3, 0],
  [5, 1],
  [2, 0],
  [8, 2],
  [6, 1],
  [0, 0],
  [4, 1],
  [9, 3],
  [7, 2],
  [12, 4],
  [10, 2],
  [6, 1],
  [11, 3],
  [14, 5],
];
const t = ru.design;

export const metadata: Metadata = {
  title: t.pageTitle,
  robots: { index: false, follow: false },
};

const eyebrow = (index: number, title: string) => `${String(index).padStart(2, "0")} / ${title}`;

/** Против чего показываем контраст: текстовые цвета против paper, сам фон — против ink. */
const LIGHT_TOKENS = new Set<PaletteToken>([
  "paper",
  "paper-deep",
  "surface",
  "line",
  "brand-soft",
  "on-brand",
  "sale-soft",
  "night-muted",
]);
const contrastAgainst = (token: PaletteToken): string =>
  LIGHT_TOKENS.has(token) ? colorOf("ink") : colorOf("paper");

const typeScale = [
  { name: "display-xl", cls: "font-display text-display-xl", sample: t.typography.sampleXl },
  { name: "display-lg", cls: "font-display text-display-lg", sample: t.typography.sampleLg },
  { name: "display-md", cls: "font-display text-display-md", sample: t.typography.sampleMd },
  { name: "2xl", cls: "text-2xl font-medium", sample: t.typography.sampleMd },
  { name: "xl", cls: "text-xl", sample: t.typography.sampleMd },
  { name: "lg", cls: "text-lg", sample: t.typography.sampleBody },
  { name: "base", cls: "text-base", sample: t.typography.sampleBody },
  { name: "sm", cls: "text-sm", sample: t.typography.sampleBody },
  { name: "xs", cls: "text-xs", sample: t.typography.sampleBody },
  { name: "label", cls: "eyebrow", sample: t.typography.sampleLabel },
] as const;

const spacingSteps = [1, 2, 3, 4, 6, 8, 12, 16, 24] as const;

export default async function DesignPage() {
  // Витрина существует только в разработке; в production маршрут отдаёт 404.
  if (!isDev) notFound();

  const [{ items: gridItems }, collections, facets] = await Promise.all([
    productRepository.list({ pageSize: 8 }),
    collectionRepository.list(),
    productRepository.getFacets({ city: siteConfig.defaultCity }, PRICE_RANGES),
  ]);

  // Три «показательные» карточки: обычная, со скидкой и последним размером, новинка.
  const [plain, saleLast, fresh] = await Promise.all([
    productRepository.getBySlug("bomber-chernyj-na-molnii"),
    productRepository.getBySlug("kurtka-rubashka-s-karmanami"),
    productRepository.getBySlug("zhaket-bez-vorotnika-temno-sinij"),
  ]);
  const stores = await storeRepository.list({ city: siteConfig.defaultCity });
  const stateCards = [
    // У настоящих вещей бутиков у всех скидка: для витрины убираем её у одной карточки.
    { label: t.cards.noDiscount, product: plain && { ...plain, oldPrice: undefined } },
    { label: t.cards.lastSize, product: saleLast },
    { label: t.cards.isNew, product: fresh },
  ];

  const styleOptions = collections.map(({ slug, title }) => ({ slug, title }));
  const currentCity = getCity(siteConfig.defaultCity) ?? cities[0]!;
  let section = 0;

  return (
    <>
      <Container className="pt-section pb-section-sm">
        <p className="mb-4 eyebrow text-muted">{ru.site.name}</p>
        <h1 className="font-display text-display-xl text-balance">{t.pageTitle}</h1>
        <p className="mt-6 max-w-[52ch] text-lg text-muted">{t.lead}</p>
      </Container>

      {/* ───────── Палитра ───────── */}
      <Section
        bordered
        id="palette"
        eyebrow={eyebrow(++section, t.sections.palette)}
        title={t.sections.palette}
      >
        <ul className="grid grid-cols-2 gap-px border border-line bg-line md:grid-cols-4">
          {palette.map(({ token, hex }) => {
            const ratio = contrastRatio(hex, contrastAgainst(token));
            return (
              <li key={token} className="bg-surface p-3">
                <div
                  className="h-24 rounded-md border border-line md:h-32"
                  style={{ backgroundColor: hex }}
                />
                <p className="mt-3 eyebrow">{token}</p>
                <p className="text-sm text-muted figures">{hex}</p>
                <p className="mt-1 text-sm">{t.palette.usage[token]}</p>
                <p className="mt-1 text-xs text-muted figures">
                  {t.palette.contrast} {ratio.toFixed(1)}:1
                  {ratio >= AA_TEXT ? " AA" : ratio >= AA_UI ? " AA UI" : ""}
                </p>
              </li>
            );
          })}
        </ul>
      </Section>

      {/* ───────── Типографика ───────── */}
      <Section
        bordered
        id="typography"
        eyebrow={eyebrow(++section, t.sections.typography)}
        title={t.sections.typography}
      >
        <div className="grid-page gap-y-10">
          <div className="col-span-4 border-t border-line pt-3 md:col-span-4 lg:col-span-4">
            <p className="mb-3 eyebrow text-muted">{t.typography.display}</p>
            <p className="font-display text-display-md text-balance">{t.typography.sampleLg}</p>
          </div>
          <div className="col-span-4 border-t border-line pt-3 md:col-span-4 lg:col-span-4">
            <p className="mb-3 eyebrow text-muted">{t.typography.text}</p>
            <p className="text-lg">{t.typography.sampleBody}</p>
          </div>
          <div className="col-span-4 border-t border-line pt-3 md:col-span-8 lg:col-span-4">
            <p className="mb-3 eyebrow text-muted">{t.typography.mono}</p>
            <p className="text-lg figures">{t.typography.sampleGlyphs}</p>
          </div>
        </div>

        <ul className="mt-12 border-t border-line">
          {typeScale.map(({ name, cls, sample }) => (
            <li key={name} className="grid-page items-baseline gap-y-2 border-b border-line py-5">
              <p className="col-span-4 text-xs text-muted figures md:col-span-1">{name}</p>
              <p
                className={cn(
                  "col-span-4 md:col-span-7 lg:col-span-11",
                  cls.includes("text-display") && "text-balance",
                  cls,
                )}
              >
                {sample}
              </p>
            </li>
          ))}
        </ul>
      </Section>

      {/* ───────── Ритм и сетка ───────── */}
      <Section
        bordered
        id="spacing"
        eyebrow={eyebrow(++section, t.sections.spacing)}
        title={t.sections.spacing}
      >
        <p className="mb-4 eyebrow text-muted">{t.spacing.scale}</p>
        <ul className="mb-12 flex flex-col gap-2">
          {spacingSteps.map((step) => (
            <li key={step} className="flex items-center gap-4">
              <span className="w-24 shrink-0 text-xs text-muted figures">
                {step} · {step * 4}px
              </span>
              <span className="h-3 rounded-full bg-brand" style={{ width: `${step * 4}px` }} />
            </li>
          ))}
        </ul>

        <p className="mb-4 eyebrow text-muted">{t.spacing.grid}</p>
        <div className="grid-page">
          {Array.from({ length: 12 }, (_, index) => (
            <div
              key={index}
              className={cn(
                "flex h-16 items-end border border-line bg-paper-deep p-1 text-xs text-muted figures",
                index >= 8 ? "hidden lg:flex" : index >= 4 ? "hidden md:flex" : undefined,
              )}
            >
              {index + 1}
            </div>
          ))}
        </div>
      </Section>

      {/* ───────── Кнопки ───────── */}
      <Section
        bordered
        id="buttons"
        eyebrow={eyebrow(++section, t.sections.buttons)}
        title={t.sections.buttons}
      >
        <div className="grid-page gap-y-10">
          <div className="col-span-4 md:col-span-8 lg:col-span-7">
            <p className="mb-3 eyebrow text-muted">{t.buttons.states}</p>
            <div className="flex flex-col gap-4">
              {(["primary", "secondary", "ghost"] as const).map((variant) => (
                <div key={variant} className="flex flex-wrap items-center gap-3">
                  <Button variant={variant}>{t.buttons[variant]}</Button>
                  <Button variant={variant} loading>
                    {t.buttons.loading}
                  </Button>
                  <Button variant={variant} disabled>
                    {t.buttons.disabled}
                  </Button>
                </div>
              ))}
            </div>
          </div>
          <div className="col-span-4 md:col-span-8 lg:col-span-5">
            <p className="mb-3 eyebrow text-muted">{t.buttons.sizes}</p>
            <div className="flex flex-wrap items-center gap-3">
              <Button size="sm">{t.buttons.small}</Button>
              <Button size="md">{t.buttons.medium}</Button>
              <Button size="lg">{t.buttons.large}</Button>
            </div>
            <div className="mt-4">
              <ButtonLink
                href={routes.design}
                variant="secondary"
                iconStart={<MapPin className="size-4" aria-hidden />}
              >
                {t.buttons.withIcon}
              </ButtonLink>
            </div>
          </div>
        </div>
      </Section>

      {/* ───────── Формы ───────── */}
      <Section
        bordered
        id="forms"
        eyebrow={eyebrow(++section, t.sections.forms)}
        title={t.sections.forms}
      >
        <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-4">
          <Input
            label={t.forms.inputLabel}
            placeholder={t.forms.inputPlaceholder}
            hint={t.forms.inputHint}
          />
          <Input label={t.forms.inputErrorLabel} defaultValue="abc" error={t.forms.inputError} />
          <Input label={t.forms.priceLabel} defaultValue="18000" disabled className="figures" />
          <Select label={t.forms.selectLabel} defaultValue="newest">
            <option value="newest">{t.forms.sortNewest}</option>
            <option value="asc">{t.forms.sortAsc}</option>
            <option value="desc">{t.forms.sortDesc}</option>
          </Select>
        </div>
        <div className="mt-10 max-w-md">
          <CheckboxDemo />
        </div>
      </Section>

      {/* ───────── Чипы и размеры ───────── */}
      <Section
        bordered
        id="chips"
        eyebrow={eyebrow(++section, t.sections.chips)}
        title={t.sections.chips}
      >
        <ChipsDemo styles={styleOptions.slice(0, 5).map((style) => style.title)} />
        <div className="mt-12">
          <FilterDemo facets={facets} priceRanges={priceRangeOptions(facets.priceRanges)} />
        </div>
      </Section>

      {/* ───────── Бейджи ───────── */}
      <Section
        bordered
        compact
        id="badges"
        eyebrow={eyebrow(++section, t.sections.badges)}
        title={t.sections.badges}
      >
        <div className="flex flex-wrap items-center gap-3">
          <Badge tone="sale">{ru.badges.discount(25)}</Badge>
          <Badge tone="outline">{ru.badges.lastSize}</Badge>
          <Badge tone="ink">{ru.badges.isNew}</Badge>
          <Badge tone="brand">{ru.sizePicker.legend}</Badge>
        </div>
      </Section>

      {/* ───────── Табы и диалог ───────── */}
      <Section
        bordered
        id="tabs"
        eyebrow={eyebrow(++section, t.sections.tabs)}
        title={t.sections.tabs}
      >
        <TabsDemo />
      </Section>

      <Section
        bordered
        compact
        id="dialog"
        eyebrow={eyebrow(++section, t.sections.dialog)}
        title={t.sections.dialog}
      >
        <DialogDemo />
      </Section>

      {/* ───────── Скелетоны и пустое состояние ───────── */}
      <Section
        bordered
        id="loading"
        eyebrow={eyebrow(++section, t.sections.loading)}
        title={t.sections.loading}
      >
        <ProductGridSkeleton count={4} />
      </Section>

      <Section
        bordered
        id="empty"
        eyebrow={eyebrow(++section, t.sections.empty)}
        title={t.sections.empty}
      >
        <EmptyState
          title={t.empty.title}
          description={t.empty.text}
          action={<Button variant="secondary">{t.empty.action}</Button>}
        />
      </Section>

      {/* ───────── Карточки ───────── */}
      <Section
        bordered
        id="cards"
        eyebrow={eyebrow(++section, t.sections.cards)}
        title={t.sections.cards}
      >
        <p className="mb-4 eyebrow text-muted">{t.cards.states}</p>
        <ul className="mb-16 grid grid-cols-2 gap-x-3 gap-y-8 md:grid-cols-3 md:gap-x-6 lg:max-w-[75%]">
          {stateCards.map(({ label, product }) =>
            product ? (
              <li key={product.id}>
                <p className="mb-2 min-h-8 eyebrow text-brand">{label}</p>
                <ProductGrid
                  products={[product]}
                  className="grid-cols-1 md:grid-cols-1 lg:grid-cols-1"
                />
              </li>
            ) : null,
          )}
        </ul>

        <p className="mb-4 eyebrow text-muted">{t.cards.grid}</p>
        <ProductGrid products={gridItems} />
      </Section>

      {/* ───────── Уведомления ───────── */}
      <Section
        bordered
        id="feedback"
        eyebrow={eyebrow(++section, t.sections.feedback)}
        title={t.sections.feedback}
      >
        <div className="grid max-w-3xl gap-4">
          <Notice tone="info" title={t.feedback.infoTitle}>
            {t.feedback.infoText}
          </Notice>
          <Notice tone="warning" title={t.feedback.warningTitle}>
            {t.feedback.warningText}
          </Notice>
          <Notice tone="success" title={t.feedback.successTitle}>
            {t.feedback.successText}
          </Notice>
          <Notice tone="error" title={t.feedback.errorTitle}>
            {t.feedback.errorText}
          </Notice>
        </div>
      </Section>

      {/* ───────── Статистика кабинета ───────── */}
      <Section
        bordered
        compact
        id="stats"
        eyebrow={eyebrow(++section, t.sections.stats)}
        title={t.sections.stats}
      >
        <div className="max-w-md rounded-lg bg-surface p-5 shadow-card">
          <StatsChart
            title={t.stats.title}
            legendViews={t.stats.views}
            legendContacts={t.stats.contacts}
            points={STATS_SAMPLE.map(([views, contacts], i) => ({
              label: String(i + 1),
              views,
              contacts,
              description: t.stats.day(i + 1, views, contacts),
            }))}
          />
        </div>
      </Section>

      {/* ───────── Аккордеон ───────── */}
      <Section
        bordered
        compact
        id="accordion"
        eyebrow={eyebrow(++section, t.sections.accordion)}
        title={t.sections.accordion}
      >
        <AccordionDemo />
      </Section>

      {/* ───────── Хлебные крошки и страницы ───────── */}
      <Section
        bordered
        compact
        id="pages"
        eyebrow={eyebrow(++section, t.sections.pages)}
        title={t.sections.pages}
      >
        <Breadcrumbs
          label={ru.productPage.breadcrumbLabel}
          items={[
            { label: t.pages.crumbs[0], href: routes.home },
            { label: t.pages.crumbs[1], href: routes.catalog },
            { label: t.pages.crumbs[2] },
          ]}
        />
        <Pagination
          className="mt-8"
          page={5}
          pageCount={12}
          getHref={() => routes.design}
          labels={{
            nav: t.pages.pagination,
            previous: ru.catalogPage.pagination.previous,
            next: ru.catalogPage.pagination.next,
            page: ru.catalogPage.pagination.page,
            current: ru.catalogPage.pagination.current,
          }}
        />
      </Section>

      {/* ───────── Предложения недели и магазины ───────── */}
      <Section
        bordered
        compact
        id="deals"
        eyebrow={eyebrow(++section, t.sections.deals)}
        title={t.sections.deals}
      >
        <div className="-mx-gutter">
          <WeeklyDeals
            maxDiscount={Math.max(0, ...gridItems.map(getDiscountPercent))}
            href={routes.catalog}
          >
            <ProductRail
              labelledBy="finds-title"
              products={gridItems.slice(0, 5)}
              getHref={(product) => routes.product(product.slug)}
            />
          </WeeklyDeals>
        </div>
        <ul className="mt-8 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {stores.map((store) => (
            <li key={store.id}>
              <StoreCard
                store={store}
                href={routes.store(store.slug)}
                meta={
                  store.slug === "msw" && storeGallery(store.slug).length > 0
                    ? ru.storesPage.photos
                    : store.slug === "goldandblack"
                      ? ru.storesPage.soon
                      : undefined
                }
              />
            </li>
          ))}
        </ul>
      </Section>

      {/* ───────── Избранное ───────── */}
      <Section
        bordered
        compact
        id="favorite"
        eyebrow={eyebrow(++section, t.sections.favorite)}
        title={t.sections.favorite}
      >
        <div className="flex flex-wrap items-center gap-4">
          <FavoriteButton productId="design-demo-1" title={t.favorite.card} />
          <FavoriteButton productId="design-demo-2" title={t.favorite.inline} withLabel />
        </div>
      </Section>

      {/* ───────── Шапка и подвал ───────── */}
      <Section
        bordered
        id="layout"
        eyebrow={eyebrow(++section, t.sections.layout)}
        title={t.sections.layout}
      >
        <p className="mb-3 eyebrow text-muted">{t.layout.header}</p>
        <div className="mb-10 border border-line">
          <Header
            items={navItems}
            cities={cities}
            currentCity={currentCity}
            sticky={false}
            className="border-b-0"
          />
        </div>
        <p className="mb-3 eyebrow text-muted">{t.layout.footer}</p>
        <div className="border border-line">
          <Footer year={new Date().getFullYear()} />
        </div>
      </Section>

      {/* ───────── Запреты ───────── */}
      <Section bordered compact id="rules" eyebrow={eyebrow(++section, t.rules.title)}>
        <ul className="max-w-xl border-t border-ink">
          {t.rules.items.map((rule) => (
            <li key={rule} className="border-b border-line py-3 text-base">
              {rule}
            </li>
          ))}
        </ul>
      </Section>
    </>
  );
}
