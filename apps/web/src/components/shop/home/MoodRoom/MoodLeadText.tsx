import { formatCents } from "@/components/shop/PriceTag/format-cents";
import { Link } from "@/i18n/client/Link";
import { routes } from "@/lib/routes";

import type { Mood } from "../home-data/load-moods";

/**
 * Rises in after the cover. Two lines are always kept for the title and one for the author
 * (full names on hover), so the moodboard is the same height for every mood and book.
 */
export function MoodLeadText({ book }: { book: Mood["books"][number] }) {
  return (
    <div className="grid content-start gap-1.5">
      {[
        <p key="genre" className="text-xs font-bold tracking-[0.02em] uppercase opacity-75">
          {book.genre.name}
        </p>,
        <p
          key="title"
          className="line-clamp-2 min-h-[2.1em] text-[clamp(1.375rem,1rem+0.8vw,1.875rem)] leading-[1.05] font-extrabold tracking-[-0.025em] text-balance"
        >
          <Link
            href={routes.book(book.slug)}
            title={book.title}
            className="rounded-xs decoration-2 underline-offset-[0.12em] hover:underline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-current"
          >
            {book.title}
          </Link>
        </p>,
        <p key="author" title={book.authorNames} className="line-clamp-1 text-base">
          {book.authorNames}
        </p>,
        <p key="price" className="pt-2 text-xl font-black tabular-nums">
          {formatCents(book.priceCents)}
        </p>,
      ].map((node, k) => (
        <div
          key={k}
          style={{ transitionDelay: `${160 + k * 25}ms` }}
          className="transition-[opacity,translate] duration-(--motion-standard) ease-page starting:translate-y-2 starting:opacity-0"
        >
          {node}
        </div>
      ))}
    </div>
  );
}
