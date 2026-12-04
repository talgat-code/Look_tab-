import Image from "next/image";
import Link from "next/link";
import { ru } from "@/content/ru";
import { routes } from "@/config/navigation";
import { cn } from "@/lib/cn";

export function Wordmark({ className }: { className?: string }) {
  return (
    <Link
      href={routes.home}
      aria-label={ru.common.home}
      className={cn("inline-flex h-11 items-center", className)}
    >
      <Image
        src="/images/logo.png"
        alt={ru.site.name}
        width={120}
        height={40}
        priority
        className="h-8 w-auto object-contain"
      />
    </Link>
  );
}
