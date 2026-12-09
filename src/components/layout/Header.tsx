"use client";

import { UserRound } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";
import { ownBottomBarPrefixes, type NavItem } from "@/config/navigation";
import { ru } from "@/content/ru";
import { cn } from "@/lib/cn";
import type { City } from "@/types";
import { CityPicker } from "./CityPicker";
import { Container } from "./Container";
import { NavLink } from "./NavLink";
import { Wordmark } from "./Wordmark";

interface HeaderProps {
  items: readonly NavItem[];
  cities: readonly City[];
  currentCity: City;
  /** Ссылка на избранное со счётчиком (клиентский остров из features). */
  favorites?: ReactNode;
  sticky?: boolean;
  className?: string;
}

/** Разделы в строке шапки десктопа: «Главная» — это логотип, избранное и профиль — иконки справа. */
const INLINE_KEYS = new Set(["catalog", "stores"]);

export function Header({
  items,
  cities,
  currentCity,
  favorites,
  sticky = true,
  className,
}: HeaderProps) {
  const pathname = usePathname();
  // На странице товара телефон показывает свою панель «← Товар», как в макете.
  const ownMobileBar = ownBottomBarPrefixes.some((prefix) => pathname.startsWith(prefix));
  const inline = items.filter((item) => INLINE_KEYS.has(item.key));
  const profile = items.find((item) => item.key === "profile");

  return (
    <header
      className={cn(
        "z-40 border-b border-line bg-paper",
        sticky && "sticky top-0",
        ownMobileBar && "max-md:hidden",
        className,
      )}
    >
      <Container className="flex h-16 items-center justify-between gap-4">
        <Wordmark priority />

        {inline.length > 0 && (
          <nav aria-label={ru.common.mainNav} className="hidden md:block">
            <ul className="flex items-center gap-1">
              {inline.map((item) => (
                <li key={item.key}>
                  <NavLink
                    href={item.href}
                    className="inline-flex h-11 items-center rounded-full px-4 text-sm font-semibold transition-colors hover:bg-paper-deep"
                    activeClassName="bg-brand-soft text-brand"
                  >
                    {ru.nav[item.key]}
                  </NavLink>
                </li>
              ))}
            </ul>
          </nav>
        )}

        <div className="flex items-center gap-1 md:gap-2">
          <CityPicker cities={cities} current={currentCity} />
          {favorites && <div className="hidden md:block">{favorites}</div>}
          {profile && (
            <Link
              href={profile.href}
              aria-label={ru.nav.profile}
              className="hidden size-11 items-center justify-center rounded-full transition-colors hover:bg-paper-deep md:inline-flex"
            >
              <UserRound className="size-5" aria-hidden />
            </Link>
          )}
        </div>
      </Container>
    </header>
  );
}
