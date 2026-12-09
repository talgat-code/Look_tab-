"use client";

import { ArrowLeft, Share } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { routes } from "@/config/navigation";
import { ru } from "@/content/ru";
import { cn } from "@/lib/cn";

const t = ru.productPage.topBar;

interface ProductTopBarProps {
  title: string;
  url: string;
  className?: string;
}

const iconButton =
  "inline-flex size-11 items-center justify-center rounded-full transition-colors hover:bg-paper-deep";

/**
 * Панель страницы товара на телефоне: «← Товар ⤴».
 * «Назад» возвращает по истории, а если страницу открыли по ссылке — ведёт в каталог.
 * «Поделиться» — системное меню (Web Share API), без него ссылка копируется в буфер.
 */
export function ProductTopBar({ title, url, className }: ProductTopBarProps) {
  const router = useRouter();
  const [status, setStatus] = useState<"" | "copied" | "failed">("");

  useEffect(() => {
    if (!status) return;
    const timer = window.setTimeout(() => setStatus(""), 2500);
    return () => window.clearTimeout(timer);
  }, [status]);

  function goBack() {
    if (window.history.length > 1) router.back();
    else router.push(routes.catalog);
  }

  async function share() {
    if (navigator.share) {
      try {
        await navigator.share({ title, url });
        return;
      } catch (error) {
        // Пользователь закрыл меню — это не ошибка.
        if (error instanceof DOMException && error.name === "AbortError") return;
      }
    }
    try {
      await navigator.clipboard.writeText(url);
      setStatus("copied");
    } catch {
      setStatus("failed");
    }
  }

  return (
    <div
      className={cn(
        "sticky top-0 z-40 -mx-gutter flex h-14 items-center justify-between bg-paper px-2",
        className,
      )}
    >
      <button type="button" onClick={goBack} aria-label={t.back} className={iconButton}>
        <ArrowLeft className="size-6" aria-hidden />
      </button>
      <p className="text-base font-bold" aria-hidden>
        {t.title}
      </p>
      <button type="button" onClick={share} aria-label={t.share} className={iconButton}>
        <Share className="size-5" aria-hidden />
      </button>
      <p
        role="status"
        className={cn(
          "absolute top-full left-1/2 -translate-x-1/2 rounded-full bg-ink px-4 py-2 text-sm font-medium whitespace-nowrap text-paper shadow-raised transition-opacity",
          status ? "opacity-100" : "pointer-events-none opacity-0",
        )}
      >
        {status === "copied" ? t.copied : status === "failed" ? t.copyFailed : ""}
      </p>
    </div>
  );
}
