"use client";

import { Heart, House, LayoutGrid, Store, UserRound, type LucideIcon } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";
import { ownBottomBarPrefixes, type NavItem, type NavKey } from "@/config/navigation";
import { ru } from "@/content/ru";
import { cn } from "@/lib/cn";

const ICONS: Record<NavKey, LucideIcon> = {
  home: House,
  catalog: LayoutGrid,
  stores: Store,
  favorites: Heart,
  profile: UserRound,
};

interface BottomNavProps {
  items: readonly NavItem[];
  /** Подпись пункта «Избранное» со счётчиком (клиентский остров из features). Заменяет обычную подпись. */
  favoritesBadge?: ReactNode;
  className?: string;
}

function isActive(pathname: string, href: string): boolean {
  return href === "/" ? pathname === "/" : pathname === href || pathname.startsWith(`${href}/`);
}

/** Нижнее меню телефона. На десктопе его роль играет шапка. */
export function BottomNav({ items, favoritesBadge, className }: BottomNavProps) {
  const pathname = usePathname();
  if (ownBottomBarPrefixes.some((prefix) => pathname.startsWith(prefix))) return null;

  return (
    <nav
      aria-label={ru.common.mobileNav}
      className={cn(
        "fixed inset-x-0 bottom-0 z-40 rounded-t-xl bg-surface pb-safe shadow-bar md:hidden",
        className,
      )}
    >
      <ul className="grid grid-cols-5">
        {items.map((item) => {
          const Icon = ICONS[item.key];
          const active = isActive(pathname, item.href);
          return (
            <li key={item.key}>
              <Link
                href={item.href}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "relative flex h-16 flex-col items-center justify-center gap-1 text-xs transition-colors",
                  active ? "font-semibold text-brand" : "text-muted hover:text-ink",
                )}
              >
                <Icon className="size-6" strokeWidth={active ? 2.25 : 1.75} aria-hidden />
                {/* Избранное подписывает себя само (клиентский остров со счётчиком): так
                    доступное имя собирается без лишних пробелов — «Избранное, товаров: 1». */}
                {item.key === "favorites" && favoritesBadge ? favoritesBadge : ru.nav[item.key]}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
