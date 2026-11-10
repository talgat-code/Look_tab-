"use client";

import * as DialogPrimitive from "@radix-ui/react-dialog";
import { MapPin, Menu } from "lucide-react";
import { ru } from "@/content/ru";
import { cn } from "@/lib/cn";
import { DialogClose, DialogCloseButton, DialogOverlay, DialogPortal } from "../ui/Dialog";
import { NavLink } from "./NavLink";

export interface MobileNavItem {
  href: string;
  label: string;
}

interface MobileNavProps {
  items: readonly MobileNavItem[];
  cityName: string;
  className?: string;
}

/**
 * Меню для телефона: панель справа поверх страницы. Построено на Dialog (Radix):
 * фокус остаётся внутри, Esc закрывает, фокус возвращается на кнопку меню.
 */
export function MobileNav({ items, cityName, className }: MobileNavProps) {
  return (
    <DialogPrimitive.Root>
      <DialogPrimitive.Trigger
        aria-label={ru.common.openMenu}
        className={cn(
          "-mr-2 inline-flex size-11 items-center justify-center rounded-sm transition-colors hover:bg-paper-deep",
          className,
        )}
      >
        <Menu className="size-6" aria-hidden />
      </DialogPrimitive.Trigger>

      <DialogPortal>
        <DialogOverlay />
        <DialogPrimitive.Content
          aria-describedby={undefined}
          className="fixed inset-y-0 right-0 z-50 flex w-[min(24rem,100vw)] animate-drawer-in flex-col border-l border-ink bg-paper"
        >
          <div className="flex h-16 items-center justify-between px-gutter">
            <DialogPrimitive.Title className="label-mono text-muted">
              {ru.common.mobileNav}
            </DialogPrimitive.Title>
            <DialogCloseButton className="-mr-3" />
          </div>

          <nav aria-label={ru.common.mobileNav} className="flex-1 overflow-y-auto px-gutter">
            <ul className="border-t border-line">
              {items.map((item) => (
                <li key={item.href} className="border-b border-line">
                  <DialogClose asChild>
                    <NavLink
                      href={item.href}
                      className="flex min-h-16 items-center font-display text-2xl tracking-[-0.03em]"
                      activeClassName="text-accent"
                    >
                      {item.label}
                    </NavLink>
                  </DialogClose>
                </li>
              ))}
            </ul>
          </nav>

          <p className="flex items-center gap-2 border-t border-line px-gutter py-5 label-mono text-muted">
            <MapPin className="size-4" aria-hidden />
            {cityName}
          </p>
        </DialogPrimitive.Content>
      </DialogPortal>
    </DialogPrimitive.Root>
  );
}
