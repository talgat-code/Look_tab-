import { MapPin } from "lucide-react";
import type { ReactNode } from "react";
import type { NavItem } from "@/config/navigation";
import { ru } from "@/content/ru";
import { cn } from "@/lib/cn";
import { Container } from "./Container";
import { MobileNav } from "./MobileNav";
import { NavLink } from "./NavLink";
import { Wordmark } from "./Wordmark";

interface HeaderProps {
  items: readonly NavItem[];
  cityName: string;
  /**
   * Ссылка «Избранное» со счётчиком. Компонент клиентский и живёт в features/favorites,
   * поэтому приходит слотом: components не импортируют features.
   */
  favorites?: ReactNode;
  /** false — шапка не липнет к верху (для витрины в /design). */
  sticky?: boolean;
  className?: string;
}

export function Header({ items, cityName, favorites, sticky = true, className }: HeaderProps) {
  const links = items.map((item) => ({ href: item.href, label: ru.nav[item.key] }));

  return (
    <header
      className={cn("z-40 border-b border-line bg-paper", sticky && "sticky top-0", className)}
    >
      <Container className="flex h-16 items-center justify-between gap-4">
        <Wordmark />

        {links.length > 0 && (
          <nav aria-label={ru.common.mainNav} className="hidden md:block">
            <ul className="flex items-center gap-8">
              {links.map((link) => (
                <li key={link.href}>
                  <NavLink
                    href={link.href}
                    className="inline-flex h-11 items-center text-sm font-medium transition-colors hover:text-accent"
                  >
                    {link.label}
                  </NavLink>
                </li>
              ))}
            </ul>
          </nav>
        )}

        <div className="flex items-center gap-1 sm:gap-3">
          <p className="hidden items-center gap-1.5 label-mono text-muted lg:flex">
            <MapPin className="size-4" aria-hidden />
            <span className="sr-only">{ru.common.city}: </span>
            {cityName}
          </p>
          {favorites}
          {links.length > 0 && (
            <MobileNav items={links} cityName={cityName} className="md:hidden" />
          )}
        </div>
      </Container>
    </header>
  );
}
