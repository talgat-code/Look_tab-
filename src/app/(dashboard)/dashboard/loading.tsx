import { Skeleton } from "@/components/ui/Skeleton";
import { ru } from "@/content/ru";

export default function DashboardLoading() {
  return (
    <div role="status" aria-label={ru.common.loading} className="flex flex-col gap-4">
      <Skeleton className="h-10 w-2/3" />
      <Skeleton className="h-32 w-full" />
      <Skeleton className="h-40 w-full" />
      <Skeleton className="h-40 w-full" />
    </div>
  );
}
