import type { SizeSystem } from "./catalog-dictionaries";

export interface Category {
  slug: string;
  title: string;
  /** Какая размерная сетка у вещей этой категории. */
  sizeSystem: SizeSystem;
}
