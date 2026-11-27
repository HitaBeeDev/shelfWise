import type { ReactNode } from "react";

import { Link, T } from "@/i18n/client";
import { cn } from "@/lib/utils";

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
    <section id={id} className={cn("grid gap-5", className)} aria-labelledby={headingId}>
      <header className="flex items-end justify-between gap-4 border-b border-line pb-3">
        <div className="grid gap-1">
          {eyebrow && (
            <p className="text-xs font-semibold tracking-[0.18em] text-ink-muted uppercase">
              {eyebrow}
            </p>
          )}
          <h2 id={headingId} className="font-serif text-2xl tracking-tight sm:text-3xl">
            {title}
          </h2>
          {description && <p className="text-sm text-ink-muted">{description}</p>}
        </div>
        {href && (
          <Link
            href={href}
            className="shrink-0 text-sm font-medium text-accent underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-ring"
          >
            <T k="shelf.seeAll" />
          </Link>
        )}
      </header>
      {children}
    </section>
  );
}
