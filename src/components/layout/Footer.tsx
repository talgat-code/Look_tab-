import Link from "next/link";
import { contacts, isDemoData } from "@/config/site";
import { footerLinks, routes, type NavItem } from "@/config/navigation";
import { ru } from "@/content/ru";
import { Container } from "./Container";
import { Wordmark } from "./Wordmark";

interface FooterProps {
  items: readonly NavItem[];
  year: number;
}

const linkClass = "inline-flex h-11 items-center text-base transition-colors hover:text-accent";

export function Footer({ items, year }: FooterProps) {
  const sections = [
    ...items.map((item) => ({ key: item.key, href: item.href, label: ru.nav[item.key] })),
    { key: "favorites", href: routes.favorites, label: ru.nav.favorites },
    ...footerLinks.map((item) => ({ key: item.key, href: item.href, label: ru.nav[item.key] })),
  ];

  return (
    <footer className="border-t border-ink">
      <Container className="py-section-sm">
        <div className="grid-page gap-y-10">
          <div className="col-span-4 md:col-span-8 lg:col-span-5">
            <Wordmark className="h-auto font-display text-display-md" />
            <p className="mt-4 max-w-[36ch] text-base text-muted">{ru.footer.about}</p>
            <p className="mt-3 max-w-[36ch] text-sm text-muted">{ru.footer.stage}</p>
          </div>

          <nav
            aria-label={ru.common.footerNav}
            className="col-span-4 md:col-span-4 lg:col-span-3 lg:col-start-7"
          >
            <p className="mb-3 label-mono text-muted">{ru.footer.sections}</p>
            <ul>
              {sections.map((item) => (
                <li key={item.key}>
                  <Link href={item.href} className={linkClass}>
                    {item.label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>

          <div className="col-span-4 md:col-span-4 lg:col-span-3 lg:col-start-10">
            <p className="mb-3 label-mono text-muted">{ru.footer.contactsTitle}</p>
            <ul>
              <li>
                <a href={`mailto:${contacts.email}`} className={linkClass}>
                  {contacts.email}
                </a>
              </li>
              <li>
                <a
                  href={`https://instagram.com/${contacts.instagram}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={linkClass}
                >
                  {ru.footer.contactInstagram}: @{contacts.instagram}
                  <span className="sr-only"> ({ru.common.opensInNewTab})</span>
                </a>
              </li>
              <li>
                <a
                  href={`https://wa.me/${contacts.whatsapp}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={linkClass}
                >
                  {ru.footer.contactWhatsapp}: {contacts.whatsappDisplay}
                  <span className="sr-only"> ({ru.common.opensInNewTab})</span>
                </a>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-12 flex flex-col gap-3 border-t border-line pt-5 text-muted">
          {isDemoData && (
            <p className="text-sm">
              <span className="mr-2 inline-flex h-6 items-center rounded-sm border border-ink px-2 label-mono text-ink">
                {ru.demo.label}
              </span>
              {ru.footer.demo}
            </p>
          )}
          <div className="flex flex-wrap justify-between gap-x-6 gap-y-2 label-mono">
            <span>{ru.footer.rights(year)}</span>
            <span>{ru.footer.city}</span>
          </div>
        </div>
      </Container>
    </footer>
  );
}
