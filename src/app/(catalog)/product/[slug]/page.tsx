import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { FreshnessDot } from "@/components/catalog/FreshnessDot";
import { PriceTag } from "@/components/catalog/PriceTag";
import { DiscountBadge, LastSizeBadge, NewBadge } from "@/components/catalog/ProductBadges";
import { ProductGallery } from "@/components/catalog/ProductGallery";
import { ProductRail } from "@/components/catalog/ProductRail";
import { StoreCard } from "@/components/catalog/StoreCard";
import { Container } from "@/components/layout/Container";
import { SectionHeading } from "@/components/layout/SectionHeading";
import { Badge } from "@/components/ui/Badge";
import { Breadcrumbs } from "@/components/ui/Breadcrumbs";
import { ButtonLink } from "@/components/ui/Button";
import { Notice } from "@/components/ui/Notice";
import { routes } from "@/config/navigation";
import { getCity, indexCatalogPages, isDemoData, siteConfig } from "@/config/site";
import { ru } from "@/content/ru";
import { ProductPurchase } from "@/features/catalog/ProductPurchase";
import { TrackView } from "@/features/tracking/TrackView";
import { ProductTopBar } from "@/features/catalog/ProductTopBar";
import { buildBreadcrumbJsonLd, buildProductJsonLd } from "@/features/catalog/product-json-ld";
import { FavoriteButton } from "@/features/favorites/FavoriteButton";
import { buildInstagramLink } from "@/features/stores/contact-links";
import { cn } from "@/lib/cn";
import { formatPrice } from "@/lib/format-price";
import { formatRelativeDate } from "@/lib/format-date";
import { serializeJsonLd } from "@/lib/json-ld";
import {
  getDiscountPercent,
  hasLastSize,
  isNewProduct,
  isPurchasable,
  isStale,
} from "@/lib/product";
import { productRepository } from "@/server/repositories";

const t = ru.productPage;

type Props = { params: Promise<{ slug: string }> };

/** Скрытый товар страницы не имеет: для всех, кроме репозитория, его как бы нет. */
async function findProduct(slug: string) {
  const product = await productRepository.getBySlug(slug, { includeUnavailable: true });
  return product && product.status !== "hidden" ? product : null;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const product = await findProduct(slug);
  if (!product) return { title: t.meta.notFoundTitle, robots: { index: false } };

  const description = t.meta.description(
    product.title,
    product.store.name,
    product.store.address,
    formatPrice(product.price),
  );
  const path = routes.product(product.slug);
  const image = product.images.find((item) => item.src)?.src ?? undefined;

  return {
    title: product.title,
    description,
    alternates: { canonical: path },
    robots: indexCatalogPages ? undefined : { index: false, follow: true },
    openGraph: {
      type: "website",
      title: product.title,
      description,
      url: path,
      ...(image ? { images: [{ url: image, alt: product.title }] } : {}),
    },
  };
}

export default async function ProductPage({ params }: Props) {
  const { slug } = await params;
  const product = await findProduct(slug);
  if (!product) notFound();

  const now = new Date();
  const available = isPurchasable(product);
  const discount = getDiscountPercent(product);
  const stale = isStale(product, now);
  const when = formatRelativeDate(product.updatedAt, now);
  const city = getCity(product.store.city)?.name ?? product.store.city;
  const instagram = buildInstagramLink(product.store);
  const similar = await productRepository.listSimilar(product.id, 5);

  const url = `${siteConfig.url}${routes.product(product.slug)}`;
  const jsonLd = [
    buildProductJsonLd(product, { url, origin: siteConfig.url }),
    buildBreadcrumbJsonLd([
      { name: ru.catalogPage.breadcrumbHome, url: `${siteConfig.url}${routes.home}` },
      { name: ru.catalogPage.title, url: `${siteConfig.url}${routes.catalog}` },
      { name: product.title, url },
    ]),
  ];

  return (
    <Container className="pb-section">
      <ProductTopBar title={product.title} url={url} className="md:hidden" />
      <Breadcrumbs
        label={t.breadcrumbLabel}
        className="hidden pt-6 md:flex"
        items={[
          { label: ru.catalogPage.breadcrumbHome, href: routes.home },
          { label: ru.catalogPage.title, href: routes.catalog },
          { label: product.title },
        ]}
      />

      <div className="grid-page gap-y-5 md:mt-4 md:gap-y-8">
        <ProductGallery
          images={product.images}
          title={product.title}
          className="col-span-4 md:col-span-8 lg:col-span-7"
          badges={
            available ? (
              <>
                {discount > 0 && <DiscountBadge percent={discount} />}
                {hasLastSize(product) && <LastSizeBadge />}
                {isNewProduct(product, now) && <NewBadge />}
              </>
            ) : (
              <Badge tone="ink">{t.soldOut.badge}</Badge>
            )
          }
          action={<FavoriteButton productId={product.id} title={product.title} />}
        />

        <div className="col-span-4 flex flex-col gap-5 md:col-span-8 lg:col-span-5 lg:col-start-8">
          <header className="flex flex-col gap-2">
            {available && (
              <p
                className={cn(
                  "flex items-center gap-2 text-sm font-medium",
                  stale ? "text-danger" : "text-brand",
                )}
              >
                <FreshnessDot stale={stale} className="size-2" />
                {stale ? ru.product.staleConfirmed(when) : ru.product.confirmed(when)}
              </p>
            )}
            <h1 className="font-display text-2xl leading-tight text-balance md:text-display-md">
              {product.title}
            </h1>
            <PriceTag price={product.price} oldPrice={product.oldPrice} size="lg" />
            {isDemoData && <p className="text-xs text-muted">{t.demoNote}</p>}
          </header>

          {available && stale && (
            <Notice tone="warning" title={t.stale.title}>
              {t.stale.text(when)}
            </Notice>
          )}

          <TrackView type="card_view" productId={product.id} storeId={product.store.id} />
          {available ? (
            <ProductPurchase product={product} url={url} />
          ) : (
            <div className="flex flex-col items-start gap-4">
              <Notice tone="warning" title={t.soldOut.badge} className="w-full">
                {t.soldOut.text}
              </Notice>
              {/* Если похожих нет, всё равно оставляем путь дальше. */}
              {similar.length === 0 && (
                <ButtonLink href={routes.catalog} variant="secondary">
                  {t.soldOut.catalog}
                </ButtonLink>
              )}
            </div>
          )}

          <section aria-labelledby="store-title" className="flex flex-col gap-3">
            <h2 id="store-title" className="sr-only">
              {t.store.title}
            </h2>
            <StoreCard
              variant="row"
              store={product.store}
              href={routes.store(product.store.slug)}
            />
            <dl className="grid grid-cols-[auto_1fr] gap-x-6 gap-y-1 px-1 text-sm">
              <dt className="text-muted">{t.store.city}</dt>
              <dd>{city}</dd>
              <dt className="text-muted">{t.store.hours}</dt>
              <dd>{product.store.workingHours}</dd>
              {instagram && (
                <>
                  <dt className="self-center text-muted">{t.store.instagram}</dt>
                  <dd>
                    <a
                      href={instagram}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex min-h-11 items-center font-medium text-brand underline underline-offset-4 hover:text-brand-deep"
                    >
                      @{product.store.instagram}
                      <span className="sr-only"> ({ru.common.opensInNewTab})</span>
                    </a>
                  </dd>
                </>
              )}
            </dl>
          </section>

          <section aria-labelledby="description-title" className="border-t border-line pt-5">
            <h2 id="description-title" className="mb-2 text-base font-semibold">
              {t.descriptionTitle}
            </h2>
            <p className="max-w-[56ch] text-base text-muted">{product.description}</p>
          </section>
        </div>
      </div>

      {similar.length > 0 && (
        <section aria-labelledby="similar-title" className="mt-section-sm">
          <SectionHeading id="similar-title" title={t.similar.title} className="mb-1" />
          <p className="mb-4 text-sm text-muted">{t.similar.lead}</p>
          <ProductRail
            labelledBy="similar-title"
            products={similar}
            now={now}
            getHref={(item) => routes.product(item.slug)}
            renderAction={(item) => <FavoriteButton productId={item.id} title={item.title} />}
          />
        </section>
      )}

      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: serializeJsonLd(jsonLd) }}
      />
    </Container>
  );
}
