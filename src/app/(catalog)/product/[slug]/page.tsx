import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ProductGallery } from "@/components/catalog/ProductGallery";
import { ProductGrid } from "@/components/catalog/ProductGrid";
import { PriceTag } from "@/components/catalog/PriceTag";
import { DiscountBadge, LastSizeBadge, NewBadge } from "@/components/catalog/ProductBadges";
import { Container } from "@/components/layout/Container";
import { Breadcrumbs } from "@/components/ui/Breadcrumbs";
import { ButtonLink } from "@/components/ui/Button";
import { Notice } from "@/components/ui/Notice";
import { routes } from "@/config/navigation";
import { getCity, indexCatalogPages, isDemoData, siteConfig } from "@/config/site";
import { ru } from "@/content/ru";
import { ProductPurchase } from "@/features/catalog/ProductPurchase";
import { buildBreadcrumbJsonLd, buildProductJsonLd } from "@/features/catalog/product-json-ld";
import { FavoriteButton } from "@/features/favorites/FavoriteButton";
import { buildInstagramLink } from "@/features/stores/contact-links";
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
  const similar = await productRepository.listSimilar(product.id, 4);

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
    <Container className="pt-6 pb-section">
      <Breadcrumbs
        label={t.breadcrumbLabel}
        items={[
          { label: ru.catalogPage.breadcrumbHome, href: routes.home },
          { label: ru.catalogPage.title, href: routes.catalog },
          { label: product.title },
        ]}
      />

      <div className="mt-4 grid-page gap-y-8">
        <ProductGallery
          images={product.images}
          title={product.title}
          className="col-span-4 md:col-span-8 lg:col-span-7"
        />

        <div className="col-span-4 md:col-span-8 lg:col-span-5 lg:col-start-8">
          <div className="flex flex-col gap-6">
            <header>
              <div className="mb-3 flex flex-wrap items-center gap-2">
                {!available && <span className="label-mono text-accent">{t.soldOut.badge}</span>}
                {available && discount > 0 && <DiscountBadge percent={discount} />}
                {available && hasLastSize(product) && <LastSizeBadge />}
                {available && isNewProduct(product, now) && <NewBadge />}
              </div>
              <p className="mb-2 label-mono text-muted">{product.store.name}</p>
              <h1 className="font-display text-display-md text-balance">{product.title}</h1>
              <PriceTag
                price={product.price}
                oldPrice={product.oldPrice}
                size="lg"
                className="mt-4"
              />
              {isDemoData && <p className="mt-2 label-mono text-muted">{t.demoNote}</p>}
            </header>

            {!available && (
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

            {available && (
              <div className="flex flex-col gap-3">
                <p className="figures text-sm text-muted">{t.updated(when)}</p>
                {stale && (
                  <Notice tone="warning" title={t.stale.title}>
                    {t.stale.text(when)}
                  </Notice>
                )}
              </div>
            )}

            {available ? (
              <ProductPurchase product={product} />
            ) : (
              <div>
                <FavoriteButton productId={product.id} title={product.title} withLabel />
              </div>
            )}

            <section aria-labelledby="description-title" className="border-t border-line pt-6">
              <h2 id="description-title" className="mb-3 label-mono text-muted">
                {t.descriptionTitle}
              </h2>
              <p className="max-w-[56ch] text-base">{product.description}</p>
            </section>

            <section aria-labelledby="store-title" className="border-t border-line pt-6">
              <h2 id="store-title" className="mb-4 label-mono text-muted">
                {t.store.title}
              </h2>
              <p className="mb-4 text-lg font-medium">{product.store.name}</p>
              <dl className="grid grid-cols-[auto_1fr] gap-x-6 gap-y-3 text-sm">
                <dt className="text-muted">{t.store.address}</dt>
                <dd>{product.store.address}</dd>
                <dt className="text-muted">{t.store.city}</dt>
                <dd>{city}</dd>
                <dt className="text-muted">{t.store.hours}</dt>
                <dd>{product.store.workingHours}</dd>
                {instagram && (
                  <>
                    <dt className="text-muted">{t.store.instagram}</dt>
                    <dd>
                      <a
                        href={instagram}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex min-h-11 items-center underline underline-offset-4 hover:text-accent"
                      >
                        @{product.store.instagram}
                        <span className="sr-only"> ({ru.common.opensInNewTab})</span>
                      </a>
                    </dd>
                  </>
                )}
              </dl>
            </section>
          </div>
        </div>
      </div>

      {similar.length > 0 && (
        <section aria-labelledby="similar-title" className="mt-section border-t border-ink pt-8">
          <h2 id="similar-title" className="font-display text-display-md">
            {t.similar.title}
          </h2>
          <p className="mt-2 mb-8 text-muted">{t.similar.lead}</p>
          <ProductGrid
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
