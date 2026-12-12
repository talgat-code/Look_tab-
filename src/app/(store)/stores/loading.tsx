import { Container } from "@/components/layout/Container";
import { Skeleton } from "@/components/ui/Skeleton";
import { ru } from "@/content/ru";

export default function StoresLoading() {
  return (
    <Container className="pt-6 pb-section md:pt-section-sm">
      <div role="status" aria-label={ru.common.loading} className="flex flex-col gap-6">
        <Skeleton className="h-10 w-1/2" />
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 md:gap-5 lg:grid-cols-3">
          {Array.from({ length: 3 }, (_, i) => (
            <Skeleton key={i} className="h-40 w-full rounded-lg" />
          ))}
        </div>
      </div>
    </Container>
  );
}
