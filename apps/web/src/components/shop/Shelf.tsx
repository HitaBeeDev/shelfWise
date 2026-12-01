import type { ReactNode } from "react";

import { Reveal } from "@/components/ui/Reveal";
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

/** The small line over a section title: a vermilion rule and sentence-case words. */
export function Eyebrow({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <p className={cn("flex items-center gap-3 text-sm font-medium text-ink-muted", className)}>
      <span aria-hidden className="h-0.5 w-8 bg-vermilion" />
      {children}
    </p>
  );
}

/** "See all →": understated, underlined, the arrow nudges on hover. */
export function SeeAll({ href, children }: { href: string; children?: ReactNode }) {
  return (
    <Link
      href={href}
      className="group/see inline-flex shrink-0 items-center gap-1.5 rounded-sm text-sm font-medium text-ink underline decoration-line-strong underline-offset-[6px] transition-[text-decoration-color] duration-(--motion-hover) hover:decoration-ink focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ring"
    >
      {children ?? <T k="shelf.seeAll" />}
      <span
        aria-hidden
        className="transition-transform duration-(--motion-hover) ease-emphasis group-hover/see:translate-x-1"
      >
        →
      </span>
    </Link>
  );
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
      <Reveal className="grid gap-8">
        <header data-reveal-item className="grid gap-3">
          {eyebrow && <Eyebrow>{eyebrow}</Eyebrow>}
          <div className="flex flex-wrap items-end justify-between gap-x-8 gap-y-3">
            <div className="grid max-w-2xl gap-2">
              <h2 id={headingId} className="font-serif text-title text-balance">
                {title}
              </h2>
              {description && <p className="text-pretty text-ink-muted">{description}</p>}
            </div>
            {href && <SeeAll href={href} />}
          </div>
        </header>
        {children}
      </Reveal>
    </section>
  );
}
