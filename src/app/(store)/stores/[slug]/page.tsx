import type { Metadata } from "next";
import { AtSign, Clock, MapPin, MessageCircle, Phone, Sparkles } from "lucide-react";
import Image from "next/image";
import { notFound, redirect } from "next/navigation";
import { connection } from "next/server";
import { Container } from "@/components/layout/Container";
import { Breadcrumbs } from "@/components/ui/Breadcrumbs";
import { ButtonLink } from "@/components/ui/Button";
import { EmptyState } from "@/components/ui/EmptyState";
import { routes } from "@/config/navigation";
import { indexCatalogPages } from "@/config/site";
import { ru } from "@/content/ru";
import { catalogHref } from "@/features/catalog/active-filters";
import { CatalogBrowser } from "@/features/catalog/CatalogBrowser";
import { normalizeSearchText } from "@/features/catalog/normalize-search";
import {
  build2GisLink,
  buildInstagramLink,
  buildPhoneLink,
  buildWhatsAppLink,
} from "@/features/stores/contact-links";
import { TrackContactClicks } from "@/features/tracking/TrackContactClicks";
import { TrackView } from "@/features/tracking/TrackView";
import { parseProductQuery } from "@/lib/url-state";
import { productRepository, storeGallery, storeRepository } from "@/server/repositories";

const t = ru.storePage;

type Props = {
  params: Promise<{ slug: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const store = await storeRepository.getBySlug(slug);
  if (!store) return { title: t.meta.notFoundTitle, robots: { index: false } };
  return {
    title: store.name,
    description: t.meta.description(store.name, store.address),
    alternates: { canonical: routes.store(store.slug) },
    robots: indexCatalogPages ? undefined : { index: false, follow: true },
  };
}

const external = { target: "_blank", rel: "noopener noreferrer" } as const;

export default async function StorePage({ params, searchParams }: Props) {
  // «Обновлено вчера» на карточках считается от текущего момента.
  await connection();
  const { slug } = await params;
  const store = await storeRepository.getBySlug(slug);
  if (!store) notFound();

  const basePath = routes.store(store.slug);
  // Фильтры страницы магазина — те же, что в каталоге; магазин подставляется сам.
  const { stores: _ignored, ...parsed } = parseProductQuery(await searchParams);
  void _ignored;
  const normalized = normalizeSearchText(parsed);
  if (normalized.changed) redirect(catalogHref(normalized.query, basePath));
  const urlQuery = normalized.query;
  const fixed = { stores: [store.slug] };

  const { total: storeTotal } = await productRepository.list({ ...fixed, pageSize: 1 });
  const instagram = buildInstagramLink(store);
  const hasWhatsapp = store.whatsapp.replace(/\D/g, "").length > 0;
  const hasPhone = store.phone.replace(/\D/g, "").length > 0;
  const gallery = storeTotal === 0 ? storeGallery(store.slug) : [];

  return (
    <Container className="pt-4 pb-section md:pt-6">
      <Breadcrumbs
        label={t.breadcrumbLabel}
        className="mb-4"
        items={[
          { label: ru.catalogPage.breadcrumbHome, href: routes.home },
          { label: ru.storesPage.title, href: routes.stores },
          { label: store.name },
        ]}
      />

      <section className="rounded-xl bg-surface p-5 shadow-card md:p-8">
        <div className="flex items-start gap-4">
          {store.logo && (
            <Image
              src={store.logo}
              alt=""
              width={160}
              height={160}
              priority
              className="size-16 shrink-0 rounded-lg bg-paper-deep object-cover md:size-20"
            />
          )}
          <div className="min-w-0">
            <h1 className="font-display text-display-md">{store.name}</h1>
            <p className="mt-1 max-w-prose text-base text-muted">{store.description}</p>
          </div>
        </div>

        <dl className="mt-5 grid gap-3 text-sm md:grid-cols-2">
          <div className="flex gap-2">
            <MapPin className="mt-0.5 size-4 shrink-0 text-muted" aria-hidden />
            <div>
              <dt className="sr-only">{t.address}</dt>
              <dd>
                {store.address ? (
                  <>
                    {store.address}{" "}
                    <a
                      href={build2GisLink(store)}
                      {...external}
                      className="inline-flex min-h-11 items-center font-semibold text-brand underline underline-offset-4 hover:text-brand-deep"
                    >
                      {t.openMap}
                      <span className="sr-only"> ({ru.common.opensInNewTab})</span>
                    </a>
                  </>
                ) : (
                  <span className="text-muted">{t.addressPending}</span>
                )}
              </dd>
            </div>
          </div>
          {store.workingHours && (
            <div className="flex gap-2">
              <Clock className="mt-0.5 size-4 shrink-0 text-muted" aria-hidden />
              <div>
                <dt className="sr-only">{t.hours}</dt>
                <dd>{store.workingHours}</dd>
              </div>
            </div>
          )}
        </dl>

        <TrackView type="store_view" storeId={store.id} />
        {(hasWhatsapp || hasPhone || instagram) && (
          <TrackContactClicks
            storeId={store.id}
            source="store"
            className="mt-4 flex flex-wrap gap-2"
            aria-label={t.contacts}
            role="group"
          >
            {hasWhatsapp && (
              <ButtonLink
                href={buildWhatsAppLink(store)}
                {...external}
                iconStart={<MessageCircle className="size-5" aria-hidden />}
              >
                {t.whatsapp}
                <span className="sr-only"> ({ru.common.opensInNewTab})</span>
              </ButtonLink>
            )}
            {hasPhone && (
              <ButtonLink
                href={buildPhoneLink(store)}
                variant="secondary"
                iconStart={<Phone className="size-5" aria-hidden />}
              >
                {t.call}
              </ButtonLink>
            )}
            {instagram && (
              <ButtonLink
                href={instagram}
                {...external}
                variant={hasWhatsapp ? "secondary" : "primary"}
                iconStart={<AtSign className="size-5" aria-hidden />}
              >
                {t.instagram}
                <span className="sr-only"> ({ru.common.opensInNewTab})</span>
              </ButtonLink>
            )}
          </TrackContactClicks>
        )}
      </section>

      {gallery.length > 0 ? (
        <section aria-labelledby="gallery-title" className="mt-8 md:mt-12">
          <div className="mb-4">
            <h2 id="gallery-title" className="font-display text-display-md">
              {t.gallery.title}
            </h2>
            <p className="mt-1 text-sm text-muted">{t.gallery.note}</p>
          </div>
          <ul className="grid grid-cols-2 gap-3 md:grid-cols-4 md:gap-5">
            {gallery.map((src, index) => (
              <li key={src} className="overflow-hidden rounded-lg bg-paper-deep shadow-card">
                <Image
                  src={src}
                  alt={t.gallery.alt(store.name, index + 1)}
                  width={1000}
                  height={1250}
                  sizes="(min-width: 768px) 25vw, 50vw"
                  className="aspect-[4/5] w-full object-cover"
                />
              </li>
            ))}
          </ul>
        </section>
      ) : (
        <section aria-labelledby="items-title" className="mt-8 md:mt-12">
          <div className="mb-4 flex items-baseline justify-between gap-4">
            <h2 id="items-title" className="font-display text-display-md">
              {t.itemsTitle}
            </h2>
            {storeTotal > 0 && (
              <p className="text-sm text-muted figures">{t.itemsCount(storeTotal)}</p>
            )}
          </div>
          {storeTotal === 0 ? (
            <EmptyState
              icon={<Sparkles aria-hidden />}
              title={t.empty.title}
              description={t.empty.text}
              compact
              action={
                <ButtonLink href={`${routes.catalog}?sale=1`} variant="secondary">
                  {t.empty.action}
                </ButtonLink>
              }
            />
          ) : (
            <CatalogBrowser
              urlQuery={urlQuery}
              basePath={basePath}
              fixed={fixed}
              hideStores
              headingLevel={3}
            />
          )}
        </section>
      )}
    </Container>
  );
}
