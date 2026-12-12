import { Container } from "@/components/layout/Container";
import { Skeleton } from "@/components/ui/Skeleton";
import { ru } from "@/content/ru";

export default function ProfileLoading() {
  return (
    <Container className="flex max-w-3xl flex-col gap-4 pt-6 pb-section md:pt-section-sm">
      <div role="status" aria-label={ru.common.loading} className="flex flex-col gap-4">
        <Skeleton className="h-10 w-40" />
        <Skeleton className="h-28 w-full rounded-lg" />
        <Skeleton className="h-64 w-full rounded-lg" />
      </div>
    </Container>
  );
}
