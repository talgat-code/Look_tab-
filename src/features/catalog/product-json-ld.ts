import { isPurchasable } from "@/lib/product";
import type { ProductWithStore } from "@/types";

interface Options {
  /** Абсолютный адрес страницы товара. */
  url: string;
  /** Корень сайта для превращения путей фото в абсолютные адреса. */
  origin: string;
}

/**
 * schema.org/Product с предложением. Фото включаются только настоящие (с src): плейсхолдеры
 * в структурированные данные не попадают. Наличие считается так же, как в каталоге.
 */
export function buildProductJsonLd(product: ProductWithStore, { url, origin }: Options) {
  const images = product.images
    .filter((image): image is typeof image & { src: string } => Boolean(image.src))
    .map((image) => new URL(image.src, origin).toString());

  return {
    "@context": "https://schema.org",
    "@type": "Product",
    name: product.title,
    description: product.description,
    sku: product.id,
    ...(images.length > 0 ? { image: images } : {}),
    offers: {
      "@type": "Offer",
      url,
      priceCurrency: product.currency,
      price: product.price,
      availability: isPurchasable(product)
        ? "https://schema.org/InStock"
        : "https://schema.org/OutOfStock",
      itemCondition: "https://schema.org/NewCondition",
      seller: { "@type": "Organization", name: product.store.name },
    },
  };
}

/** Хлебные крошки для поисковиков. */
export function buildBreadcrumbJsonLd(items: readonly { name: string; url: string }[]) {
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: items.map((item, index) => ({
      "@type": "ListItem",
      position: index + 1,
      name: item.name,
      item: item.url,
    })),
  };
}
