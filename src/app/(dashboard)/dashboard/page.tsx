import { ExternalLink, Plus, Settings } from "lucide-react";
import { StatsChart } from "@/components/dashboard/StatsChart";
import { Badge } from "@/components/ui/Badge";
import { ButtonLink } from "@/components/ui/Button";
import { Notice } from "@/components/ui/Notice";
import { routes } from "@/config/navigation";
import { cities, siteConfig } from "@/config/site";
import { ru } from "@/content/ru";
import { ConfirmStockButton } from "@/features/dashboard/ConfirmStockButton";
import { ProductList } from "@/features/dashboard/ProductList";
import { RegisterStoreForm } from "@/features/dashboard/RegisterStoreForm";
import { formatShortDate } from "@/lib/format-date";
import { isStale } from "@/lib/product";
import { getDashboard, getMyStore } from "@/server/dashboard/session";
import { colorRepository } from "@/server/repositories";
import type { DashboardProduct, DashboardStore, StoreStats } from "@/types";

const t = ru.dashboard;

export default async function DashboardPage() {
  const ctx = await getDashboard();
  const store = await getMyStore();
  if (!ctx || !store) return <Register />;

  const [products, stats, colors] = await Promise.all([
    ctx.api.products(store.id),
    ctx.api.stats(store.id).catch(() => null),
    colorRepository.list(),
  ]);
  const readOnly = store.status === "blocked";
  const now = new Date();
  const stale = products.filter((p) => p.status !== "hidden" && isStale(p, now)).length;

  return (
    <>
      <Header store={store} />
      {store.status === "pending" && (
        <Notice title={t.status.pending.title} role="status">
          {t.status.pending.text}
        </Notice>
      )}
      {store.status === "blocked" && (
        <Notice tone="warning" title={t.status.blocked.title}>
          {t.status.blocked.text}
        </Notice>
      )}
      {!readOnly && stale > 0 && (
        <Notice tone="warning" title={t.stale.title(stale)}>
          <p>{t.stale.text}</p>
          <div className="mt-3">
            <ConfirmStockButton />
          </div>
        </Notice>
      )}

      <Stats stats={stats} products={products} />

      <section aria-labelledby="products-title" className="flex flex-col gap-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 id="products-title" className="text-xl">
              {t.products.title}
            </h2>
            <p className="text-sm text-muted figures">{t.products.count(products.length)}</p>
          </div>
          {!readOnly && (
            <ButtonLink
              href={routes.dashboardNewProduct}
              iconStart={<Plus className="size-5" aria-hidden />}
            >
              {t.products.add}
            </ButtonLink>
          )}
        </div>
        <ProductList products={products} colors={colors} readOnly={readOnly} />
      </section>
    </>
  );
}

function Register() {
  return (
    <>
      <header>
        <h1 className="font-display text-display-lg text-balance">{t.register.title}</h1>
        <p className="mt-3 max-w-2xl text-base text-muted">{t.register.lead}</p>
      </header>
      <div className="rounded-lg bg-surface p-5 shadow-card md:p-6">
        <RegisterStoreForm cities={cities} defaultCity={siteConfig.defaultCity} />
      </div>
    </>
  );
}

function Header({ store }: { store: DashboardStore }) {
  return (
    <header className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
      <div className="min-w-0">
        <p className="eyebrow text-muted">{t.title}</p>
        <h1 className="mt-1 truncate font-display text-display-md">{store.name}</h1>
        {store.status === "approved" && (
          <Badge tone="brand" className="mt-2">
            {t.status.approved}
          </Badge>
        )}
      </div>
      <nav aria-label={t.nav.label} className="flex flex-wrap gap-2">
        {store.status === "approved" && (
          <ButtonLink
            href={routes.store(store.slug)}
            variant="secondary"
            size="sm"
            iconStart={<ExternalLink className="size-4" aria-hidden />}
          >
            {t.nav.publicPage}
          </ButtonLink>
        )}
        <ButtonLink
          href={routes.dashboardSettings}
          variant="secondary"
          size="sm"
          iconStart={<Settings className="size-4" aria-hidden />}
        >
          {t.nav.settings}
        </ButtonLink>
      </nav>
    </header>
  );
}

function Stats({
  stats,
  products,
}: {
  stats: StoreStats | null;
  products: readonly DashboardProduct[];
}) {
  const s = t.stats;
  if (!stats) {
    return (
      <section aria-labelledby="stats-title" className="rounded-lg bg-surface p-5 shadow-card">
        <h2 id="stats-title" className="text-xl">
          {s.title}
        </h2>
        <p className="mt-2 text-sm text-muted">{s.failed}</p>
      </section>
    );
  }
  const cards = [
    { label: s.views, value: stats.totals.card_view ?? 0 },
    { label: s.contacts, value: stats.totals.contact_click ?? 0 },
    { label: s.favorites, value: stats.totals.favorite_add ?? 0 },
    { label: s.storeViews, value: stats.totals.store_view ?? 0 },
  ];
  const empty = cards.every((c) => c.value === 0);
  const titles = new Map(products.map((p) => [p.id, p.title]));
  const top = stats.topProducts.filter((p) => titles.has(p.productId)).slice(0, 5);

  return (
    <section
      aria-labelledby="stats-title"
      className="flex flex-col gap-5 rounded-lg bg-surface p-5 shadow-card"
    >
      <h2 id="stats-title" className="text-xl">
        {s.title}
      </h2>
      <dl className="grid grid-cols-2 gap-3 md:grid-cols-4">
        {cards.map((card) => (
          <div key={card.label} className="rounded-md bg-paper p-3">
            <dt className="text-xs text-muted">{card.label}</dt>
            <dd className="mt-1 text-2xl font-bold figures">{card.value}</dd>
          </div>
        ))}
      </dl>
      {empty ? (
        <p className="text-sm text-muted">{s.empty}</p>
      ) : (
        <div className="grid gap-6 md:grid-cols-2">
          <StatsChart
            title={s.chartTitle}
            legendViews={s.chartLegendViews}
            legendContacts={s.chartLegendContacts}
            points={stats.daily.map((d) => {
              const label = formatShortDate(d.day);
              return { ...d, label, description: s.dayValue(label, d.views, d.contacts) };
            })}
          />
          {top.length > 0 && (
            <div>
              <h3 className="mb-2 text-sm font-medium">{s.top}</h3>
              <ol className="flex flex-col divide-y divide-line">
                {top.map((p) => (
                  <li key={p.productId} className="flex items-baseline justify-between gap-3 py-2">
                    <span className="truncate text-sm">{titles.get(p.productId)}</span>
                    <span className="shrink-0 text-xs text-muted figures">
                      {s.topViews(p.views)} · {s.topContacts(p.contacts)}
                    </span>
                  </li>
                ))}
              </ol>
            </div>
          )}
        </div>
      )}
    </section>
  );
}
