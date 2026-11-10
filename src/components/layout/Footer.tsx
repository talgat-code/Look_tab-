import Link from "next/link";
import { ru } from "@/content/ru";
import type { NavItem } from "@/config/navigation";
import { Container } from "./Container";
import { Wordmark } from "./Wordmark";

interface FooterProps {
  items: readonly NavItem[];
  year: number;
}

export function Footer({ items, year }: FooterProps) {
  return (
    <footer className="border-t border-ink">
      <Container className="py-section-sm">
        <div className="grid-page gap-y-10">
          <div className="col-span-4 md:col-span-5 lg:col-span-5">
            <Wordmark className="h-auto font-display text-display-md" />
            <p className="mt-4 max-w-[34ch] text-base text-muted">{ru.footer.about}</p>
          </div>

          {items.length > 0 && (
            <nav
              aria-label={ru.common.footerNav}
              className="col-span-4 md:col-span-3 md:col-start-6 lg:col-span-3 lg:col-start-8"
            >
              <p className="mb-3 label-mono text-muted">{ru.footer.sections}</p>
              <ul>
                {items.map((item) => (
                  <li key={item.key}>
                    <Link
                      href={item.href}
                      className="inline-flex h-11 items-center text-base transition-colors hover:text-accent"
                    >
                      {ru.nav[item.key]}
                    </Link>
                  </li>
                ))}
              </ul>
            </nav>
          )}
        </div>

        <div className="mt-12 flex flex-wrap justify-between gap-x-6 gap-y-2 border-t border-line pt-5 label-mono text-muted">
          <span>{ru.footer.rights(year)}</span>
          <span>{ru.footer.contacts}</span>
          <span>{ru.footer.draft}</span>
        </div>
      </Container>
    </footer>
  );
}
