/** Ручная стилевая подборка. Товар привязывается к ней через Product.styles. */
export interface StyleCollection {
  slug: string;
  title: string;
  description: string;
}
