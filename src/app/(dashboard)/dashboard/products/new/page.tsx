import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { routes } from "@/config/navigation";
import { ru } from "@/content/ru";
import { ProductEditor } from "@/features/dashboard/ProductEditor";
import { getMyStore } from "@/server/dashboard/session";
import { categoryRepository, collectionRepository, colorRepository } from "@/server/repositories";

export const metadata: Metadata = { title: ru.dashboard.editor.newTitle };

export default async function NewProductPage() {
  const store = await getMyStore();
  if (!store || store.status === "blocked") redirect(routes.dashboard);
  const [categories, colors, styles] = await Promise.all([
    categoryRepository.list(),
    colorRepository.list(),
    collectionRepository.list(),
  ]);
  return <ProductEditor product={null} categories={categories} colors={colors} styles={styles} />;
}
