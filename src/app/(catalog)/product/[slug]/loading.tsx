import { Container } from "@/components/layout/Container";
import { Skeleton } from "@/components/ui/Skeleton";
import { ru } from "@/content/ru";

/** Пока грузится карточка: фото 4:5 и блок покупки, чтобы страница не прыгала. */
export default function ProductLoading() {
  return (
    <Container className="pt-4 pb-section md:pt-8">
      <div
        role="status"
        aria-label={ru.common.loading}
        className="grid gap-6 md:grid-cols-2 md:gap-10"
      >
        <Skeleton className="aspect-4/5 w-full rounded-xl" />
        <div className="flex flex-col gap-4">
          <Skeleton className="h-8 w-3/4" />
          <Skeleton className="h-6 w-1/3" />
          <Skeleton className="h-11 w-full" />
          <Skeleton className="h-24 w-full" />
          <Skeleton className="h-14 w-full rounded-full" />
        </div>
      </div>
    </Container>
  );
}
