import type { ReactNode } from "react";

import { Reveal } from "@/components/ui/Reveal";
import { Link, T } from "@/i18n/client";

interface ShelfProps {
  /** Small label over the title ("This season"). */
  eyebrow?: ReactNode;
  title: ReactNode;
  description?: ReactNode;
  /** The heading's id; derived from a plain-text title when not given. */
  headingId?: string;
  /** "See all" link. */
  href?: string;
  children: ReactNode;
  className?: string;
  /** Anchor id, e.g. "moods" for /#moods. */
  id?: string;
}

/** A titled section of the home page: heading, optional "See all", content. */
export function Shelf({
  eyebrow,
  title,
  description,
  headingId: givenId,
  href,
  children,
  className,
  id,
}: ShelfProps) {
  const headingId =
    givenId ??
    `shelf-${(typeof title === "string" ? title : (id ?? "section")).toLowerCase().replace(/[^a-z0-9]+/g, "-")}`;
  return (
    <section id={id} className={className} aria-labelledby={headingId}>
      <Reveal className="grid gap-5">
        <header data-reveal-item className="grid gap-1 border-b border-line pb-3">
          {eyebrow && (
            <p className="text-xs font-semibold tracking-[0.18em] text-ink-muted uppercase">
              {eyebrow}
            </p>
          )}
          <div className="flex items-baseline justify-between gap-4">
            <h2 id={headingId} className="font-serif text-2xl tracking-tight sm:text-3xl">
              {title}
            </h2>
            {href && (
              <Link
                href={href}
                className="group/see inline-flex shrink-0 items-center gap-1 text-sm font-medium text-accent focus-visible:outline-2 focus-visible:outline-ring"
              >
                <T k="shelf.seeAll" />
                <span
                  aria-hidden
                  className="transition-transform duration-(--motion-hover) ease-emphasis group-hover/see:translate-x-1"
                >
                  →
                </span>
              </Link>
            )}
          </div>
          {description && <p className="text-sm text-ink-muted">{description}</p>}
        </header>
        {children}
      </Reveal>
    </section>
  );
}
