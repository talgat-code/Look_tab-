import { vi } from "vitest";

// Тесты проверяют поиск, фильтры и состояния на богатом вымышленном наборе: настоящих вещей
// бутиков мало, и они меняются. Реальный каталог проверяет src/data/mock/products.test.ts.
vi.mock("@/data/mock/products", async () => {
  const { products } = await import("@/data/mock/fixtures");
  return { products };
});
