import type { Metadata } from "next";
import { AtSign, Clock, MapPin, MessageCircle, Phone, Shirt } from "lucide-react";
import Image from "next/image";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { ProductGrid } from "@/components/catalog/ProductGrid";
import { Container } from "@/components/layout/Container";
import { Breadcrumbs } from "@/components/ui/Breadcrumbs";
import { ButtonLink } from "@/components/ui/Button";
import { EmptyState } from "@/components/ui/EmptyState";
import { routes } from "@/config/navigation";
import { indexCatalogPages } from "@/config/site";
import { ru } from "@/content/ru";
import { FavoriteButton } from "@/features/favorites/FavoriteButton";
import {
  build2GisLink,
  buildInstagramLink,
  buildPhoneLink,
  buildWhatsAppLink,
} from "@/features/stores/contact-links";
import { productRepository, storeRepository } from "@/server/repositories";

const t = ru.storePage;
const PAGE_SIZE = 48;

type Props = { params: Promise<{ slug: string }> };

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

export default async function StorePage({ params }: Props) {
  // «Обновлено вчера» на карточках считается от текущего момента.
  await connection();
  const { slug } = await params;
  const store = await storeRepository.getBySlug(slug);
  if (!store) notFound();

  const products = await productRepository.list({ storeId: store.id, pageSize: PAGE_SIZE });
  const instagram = buildInstagramLink(store);
  const hasWhatsapp = store.whatsapp.replace(/\D/g, "").length > 0;
  const now = new Date();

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
                {store.address}{" "}
                <a
                  href={build2GisLink(store)}
                  {...external}
                  className="inline-flex min-h-11 items-center font-semibold text-brand underline underline-offset-4 hover:text-brand-deep"
                >
                  {t.openMap}
                  <span className="sr-only"> ({ru.common.opensInNewTab})</span>
                </a>
              </dd>
            </div>
          </div>
          <div className="flex gap-2">
            <Clock className="mt-0.5 size-4 shrink-0 text-muted" aria-hidden />
            <div>
              <dt className="sr-only">{t.hours}</dt>
              <dd>{store.workingHours}</dd>
            </div>
          </div>
        </dl>

        <div className="mt-4 flex flex-wrap gap-2" aria-label={t.contacts} role="group">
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
          <ButtonLink
            href={buildPhoneLink(store)}
            variant="secondary"
            iconStart={<Phone className="size-5" aria-hidden />}
          >
            {t.call}
          </ButtonLink>
          {instagram && (
            <ButtonLink
              href={instagram}
              {...external}
              variant="secondary"
              iconStart={<AtSign className="size-5" aria-hidden />}
            >
              {t.instagram}
              <span className="sr-only"> ({ru.common.opensInNewTab})</span>
            </ButtonLink>
          )}
        </div>
      </section>

      <section aria-labelledby="items-title" className="mt-8 md:mt-12">
        <div className="mb-4 flex items-baseline justify-between gap-4">
          <h2 id="items-title" className="font-display text-display-md">
            {t.itemsTitle}
          </h2>
          <p className="text-sm text-muted figures">{t.itemsCount(products.total)}</p>
        </div>
        {products.items.length === 0 ? (
          <EmptyState
            icon={<Shirt aria-hidden />}
            title={t.empty.title}
            description={t.empty.text}
            compact
            action={
              <ButtonLink href={routes.catalog} variant="secondary">
                {t.empty.action}
              </ButtonLink>
            }
          />
        ) : (
          <ProductGrid
            products={products.items}
            now={now}
            getHref={(product) => routes.product(product.slug)}
            renderAction={(product) => (
              <FavoriteButton productId={product.id} title={product.title} />
            )}
          />
        )}
      </section>
    </Container>
  );
}
