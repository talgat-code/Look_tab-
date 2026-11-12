import { ProductGridSkeleton } from "@/components/catalog/ProductGrid";
import { Container } from "@/components/layout/Container";
import { Skeleton } from "@/components/ui/Skeleton";
import { ru } from "@/content/ru";

/** Каркас каталога на первую загрузку. Скринридеру сообщаем о загрузке одним статусом. */
export default function CatalogLoading() {
  return (
    <Container className="pt-6 pb-section">
      <p role="status" className="sr-only">
        {ru.catalogPage.loading}
      </p>
      <Skeleton className="h-4 w-48" />
      <Skeleton className="mt-6 h-14 w-2/3 max-w-lg" />
      <Skeleton className="mt-8 mb-8 h-12 w-full" />
      <div className="grid-page gap-y-8">
        <div className="col-span-3 hidden space-y-4 lg:block">
          <Skeleton className="h-12" />
          <Skeleton className="h-40" />
          <Skeleton className="h-24" />
        </div>
        <div className="col-span-4 md:col-span-8 lg:col-span-9">
          <ProductGridSkeleton count={8} className="lg:grid-cols-3 xl:grid-cols-4" />
        </div>
      </div>
    </Container>
  );
}
