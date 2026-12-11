import type { ReactNode } from "react";

import { Reveal } from "@/components/ui/Reveal";

import { Eyebrow } from "./Eyebrow";
import { SeeAll } from "./SeeAll";

export interface ShelfProps {
  eyebrow?: ReactNode;
  title: ReactNode;
  description?: ReactNode;
  /** The heading's id; derived from a plain-text title when not given. */
  headingId?: string;
  href?: string;
  children: ReactNode;
  className?: string;
  id?: string;
}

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
