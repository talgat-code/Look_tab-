import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { routes } from "@/config/navigation";
import { ru } from "@/content/ru";
import { ProductEditor } from "@/features/dashboard/ProductEditor";
import { uuidSchema } from "@/features/dashboard/schema";
import { getDashboard, getMyStore } from "@/server/dashboard/session";
import { categoryRepository, collectionRepository, colorRepository } from "@/server/repositories";

export const metadata: Metadata = { title: ru.dashboard.editor.editTitle };

interface Props {
  params: Promise<{ id: string }>;
}

export default async function EditProductPage({ params }: Props) {
  const { id } = await params;
  if (!uuidSchema.safeParse(id).success) notFound();
  const ctx = await getDashboard();
  const store = await getMyStore();
  if (!ctx || !store) redirect(routes.dashboard);

  // dashboard_product вернёт товар только участнику магазина (или админу).
  const product = await ctx.api.product(id);
  if (!product || product.storeId !== store.id) notFound();

  const [categories, colors, styles] = await Promise.all([
    categoryRepository.list(),
    colorRepository.list(),
    collectionRepository.list(),
  ]);
  return (
    <ProductEditor
      product={product}
      categories={categories}
      colors={colors}
      styles={styles}
      readOnly={store.status === "blocked"}
    />
  );
}
