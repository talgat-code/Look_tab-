import { ru } from "@/content/ru";
import { Badge } from "../ui/Badge";

export function DiscountBadge({ percent }: { percent: number }) {
  return <Badge tone="accent">{ru.badges.discount(percent)}</Badge>;
}

export function LastSizeBadge() {
  return <Badge tone="outline">{ru.badges.lastSize}</Badge>;
}

export function NewBadge() {
  return <Badge tone="ink">{ru.badges.isNew}</Badge>;
}
