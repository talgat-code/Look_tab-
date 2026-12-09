import Image from "next/image";
import Link from "next/link";
import { routes } from "@/config/navigation";
import { ru } from "@/content/ru";
import { cn } from "@/lib/cn";

interface WordmarkProps {
  /** Только в шапке: логотип входит в первый экран. */
  priority?: boolean;
  size?: "md" | "lg";
  className?: string;
}

export function Wordmark({ priority, size = "md", className }: WordmarkProps) {
  return (
    <Link
      href={routes.home}
      className={cn("inline-flex h-11 shrink-0 items-center gap-2", className)}
    >
      <Image
        src="/brand/mark.png"
        alt=""
        width={282}
        height={256}
        priority={priority}
        className={cn("w-auto", size === "lg" ? "h-12" : "h-9")}
      />
      <Image
        src="/brand/wordmark.png"
        alt={ru.site.name}
        width={670}
        height={128}
        priority={priority}
        className={cn("w-auto", size === "lg" ? "h-7" : "h-5")}
      />
    </Link>
  );
}
