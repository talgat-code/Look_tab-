import { describe, expect, it } from "vitest";
import { productRepository } from "@/server/repositories";
import { buildBreadcrumbJsonLd, buildProductJsonLd } from "./product-json-ld";

const options = { url: "https://looktap.example/product/x", origin: "https://looktap.example" };

describe("buildProductJsonLd", () => {
  it("описывает товар: имя, цена в KZT, наличие InStock, продавец", async () => {
    const product = (await productRepository.getBySlug("hudi-bazovoe-futer"))!;
    const ld = buildProductJsonLd(product, options);
    expect(ld).toMatchObject({
      "@context": "https://schema.org",
      "@type": "Product",
      name: product.title,
      offers: {
        "@type": "Offer",
        price: product.price,
        priceCurrency: "KZT",
        availability: "https://schema.org/InStock",
        url: options.url,
        seller: { name: product.store.name },
      },
    });
  });

  it("без настоящих фото поле image не выводится (плейсхолдеры не считаются)", async () => {
    const product = (await productRepository.getBySlug("hudi-bazovoe-futer"))!;
    expect(
      "image" in buildProductJsonLd({ ...product, images: [{ src: null, alt: "x" }] }, options),
    ).toBe(false);
  });

  it("настоящие фото становятся абсолютными адресами", async () => {
    const product = (await productRepository.getBySlug("hudi-bazovoe-futer"))!;
    const ld = buildProductJsonLd(
      {
        ...product,
        images: [
          { src: "/images/products/a/1.jpg", alt: "x" },
          { src: null, alt: "y" },
        ],
      },
      options,
    );
    expect(ld.image).toEqual(["https://looktap.example/images/products/a/1.jpg"]);
  });

  it("проданный товар — OutOfStock", async () => {
    const sold = (await productRepository.getBySlug("kurtka-steganaya-muzhskaya", {
      includeUnavailable: true,
    }))!;
    expect(buildProductJsonLd(sold, options).offers.availability).toBe(
      "https://schema.org/OutOfStock",
    );
  });
});

describe("buildBreadcrumbJsonLd", () => {
  it("нумерует позиции с единицы", () => {
    const ld = buildBreadcrumbJsonLd([
      { name: "Главная", url: "https://a/" },
      { name: "Каталог", url: "https://a/catalog" },
    ]);
    expect(ld.itemListElement.map((item) => item.position)).toEqual([1, 2]);
  });
});
