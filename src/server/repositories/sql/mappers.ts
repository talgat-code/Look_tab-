import type {
  Category,
  City,
  Color,
  Gender,
  ProductImage,
  ProductStatus,
  ProductWithStore,
  SizeSystem,
  Store,
  StyleCollection,
} from "@/types";

/** Магазин в JSON из функций store_json / product_json. */
export interface StoreRow {
  id: string;
  slug: string;
  name: string;
  city: string;
  address: string;
  phone: string;
  whatsapp: string;
  instagram: string | null;
  logoPath: string | null;
  workingHours: string;
  description: string;
  lat: number | null;
  lng: number | null;
  status?: string;
}

export interface ProductRow {
  id: string;
  slug: string;
  storeId: string;
  title: string;
  description: string;
  category: string;
  gender: Gender;
  price: number;
  oldPrice: number | null;
  status: ProductStatus;
  createdAt: string;
  updatedAt: string;
  store: StoreRow;
  styles: string[];
  variants: { size: string; color: string; inStock: boolean }[];
  colors: Color[];
  images: { path: string | null; alt: string; caption: string | null }[];
}

export interface DictionariesRow {
  categories: { slug: string; title: string; sizeSystem: SizeSystem }[];
  colors: Color[];
  styles: StyleCollection[];
  cities: City[];
}

/**
 * Путь файла → адрес картинки. Пути с «/» в начале — файлы из public (демо-логотипы),
 * остальные — объекты бакета Storage.
 */
export type ImageUrlResolver = (path: string, bucket: "product-images" | "avatars") => string;

export const passThroughUrls: ImageUrlResolver = (path) => path;

function resolve(path: string | null, toUrl: ImageUrlResolver): string | null {
  if (!path) return null;
  return path.startsWith("/") ? path : toUrl(path, "product-images");
}

/** Postgres отдаёт время как «2026-12-12 10:00:00+00» или ISO; приводим к ISO 8601. */
export function toIso(value: string): string {
  const parsed = Date.parse(value.includes("T") ? value : value.replace(" ", "T"));
  return Number.isNaN(parsed) ? value : new Date(parsed).toISOString();
}

export function mapStore(row: StoreRow, toUrl: ImageUrlResolver = passThroughUrls): Store {
  const store: Store = {
    id: row.id,
    slug: row.slug,
    name: row.name,
    city: row.city,
    address: row.address,
    phone: row.phone,
    whatsapp: row.whatsapp,
    workingHours: row.workingHours,
    description: row.description,
  };
  if (row.instagram) store.instagram = row.instagram;
  const logo = resolve(row.logoPath, toUrl);
  if (logo) store.logo = logo;
  if (row.lat !== null && row.lng !== null && row.lat !== undefined && row.lng !== undefined) {
    store.coordinates = { lat: row.lat, lng: row.lng };
  }
  return store;
}

export function mapProduct(
  row: ProductRow,
  toUrl: ImageUrlResolver = passThroughUrls,
): ProductWithStore {
  const images: ProductImage[] = row.images.map((image) => {
    const mapped: ProductImage = { src: resolve(image.path, toUrl), alt: image.alt };
    if (image.caption) mapped.caption = image.caption;
    return mapped;
  });
  const product: ProductWithStore = {
    id: row.id,
    slug: row.slug,
    storeId: row.storeId,
    title: row.title,
    description: row.description,
    category: row.category,
    gender: row.gender,
    styles: row.styles,
    price: row.price,
    currency: "KZT",
    images,
    variants: row.variants,
    createdAt: toIso(row.createdAt),
    updatedAt: toIso(row.updatedAt),
    status: row.status,
    store: mapStore(row.store, toUrl),
    colors: row.colors,
  };
  if (row.oldPrice !== null && row.oldPrice !== undefined) product.oldPrice = row.oldPrice;
  return product;
}

export function mapCategory(row: DictionariesRow["categories"][number]): Category {
  return { slug: row.slug, title: row.title, sizeSystem: row.sizeSystem };
}
