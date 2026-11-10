"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ComponentProps } from "react";
import { cn } from "@/lib/cn";

/** Ссылка меню: подчёркнута и помечена aria-current на своей странице и её вложенных. */
export function NavLink({
  href,
  className,
  activeClassName = "underline decoration-2 underline-offset-8",
  ...props
}: ComponentProps<typeof Link> & { activeClassName?: string }) {
  const pathname = usePathname();
  const target = typeof href === "string" ? href : (href.pathname ?? "");
  const active =
    target === "/" ? pathname === "/" : pathname === target || pathname.startsWith(`${target}/`);

  return (
    <Link
      href={href}
      aria-current={active ? "page" : undefined}
      className={cn(className, active && activeClassName)}
      {...props}
    />
  );
}
