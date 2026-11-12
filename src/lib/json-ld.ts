/**
 * Безопасная сериализация для <script type="application/ld+json">. JSON.stringify не экранирует
 * «<», поэтому строка вроде «</script>» в названии товара закрыла бы тег и позволила бы
 * внедрить разметку. Заменяем «<» на < (так рекомендует документация Next.js).
 */
export function serializeJsonLd(data: unknown): string {
  return JSON.stringify(data).replace(/</g, "\\u003c");
}
