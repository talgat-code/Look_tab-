import type { ReactNode } from "react";
import { cn } from "@/lib/cn";
import { Container } from "./Container";

interface SectionProps {
  /** Короткая моно-метка над заголовком: «01 / Палитра». */
  eyebrow?: string;
  title?: string;
  /** Правая колонка в шапке секции (описание). */
  aside?: ReactNode;
  /** Линия сверху — разделитель секций. */
  bordered?: boolean;
  /** Плотные вертикальные отступы. */
  compact?: boolean;
  id?: string;
  className?: string;
  children?: ReactNode;
}

/**
 * Секция страницы: вертикальный ритм задан токенами section / section-sm.
 * Шапка секции асимметрична: заголовок слева (5 колонок), пояснение справа (с 8-й колонки).
 */
export function Section({
  eyebrow,
  title,
  aside,
  bordered = false,
  compact = false,
  id,
  className,
  children,
}: SectionProps) {
  const headingId = id && title ? `${id}-title` : undefined;
  return (
    <section
      id={id}
      aria-labelledby={headingId}
      className={cn(bordered && "border-t border-line", className)}
    >
      <Container className={compact ? "py-section-sm" : "py-section"}>
        {(eyebrow || title || aside) && (
          <header className="mb-8 grid-page md:mb-12">
            <div className="col-span-4 md:col-span-5 lg:col-span-6">
              {eyebrow && <p className="mb-3 label-mono text-muted">{eyebrow}</p>}
              {title && (
                <h2 id={headingId} className="font-display text-display-lg text-balance">
                  {title}
                </h2>
              )}
            </div>
            {aside && (
              <div className="col-span-4 mt-4 text-base text-muted md:col-span-3 md:col-start-6 md:mt-0 lg:col-span-4 lg:col-start-9">
                {aside}
              </div>
            )}
          </header>
        )}
        {children}
      </Container>
    </section>
  );
}
