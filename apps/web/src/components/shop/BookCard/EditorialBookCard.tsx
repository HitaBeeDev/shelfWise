import type { ProductSummary } from "@shelfwise/shared";
import type { CSSProperties } from "react";

import { Link } from "@/i18n/client/Link";
import { T } from "@/i18n/client/T";
import { routes } from "@/lib/routes";
import { cn } from "@/lib/utils";

import { Arrow } from "../home/Arrow";
import { type Tone } from "../home/gallery-tones/gallery-tones.types";
import { toneForBook } from "../home/gallery-tones/tone-for-book";
import { RatingStars } from "../RatingStars";
import { EditorialArt } from "./EditorialArt";
import { EditorialPrice } from "./EditorialPrice";

export function EditorialBookCard({
  book,
  sizes,
  priority,
  className,
  tone = toneForBook(book.id),
}: {
  book: ProductSummary;
  sizes: string;
  priority?: boolean;
  className?: string;
  tone?: Tone;
}) {
  return (
    <article
      data-card=""
      style={{ "--soft": tone.soft, "--deep": tone.deep } as CSSProperties}
      className={cn("group/tile relative flex h-full flex-col", className)}
    >
      <EditorialArt book={book} sizes={sizes} priority={priority} />

      {/* Title and author 4px apart; format and language 6px under them; the rating 4px
          under that, only when there are reviews (no line is kept for a missing one);
          then, at least 12px down and pinned to the tile's foot so every row's prices and
          buttons line up, the rule, the price with its note, and the button. The spare
          room of a shorter tile sits above the rule, never inside the text. */}
      <div className="flex flex-1 flex-col pt-3">
        <div className="grid content-start gap-1">
          <h3
            className="line-clamp-2 text-[0.9375rem] leading-[1.25] font-semibold tracking-[-0.005em] text-ink"
            title={book.title}
          >
            <Link
              href={routes.book(book.slug)}
              className="underline decoration-transparent decoration-[1.5px] underline-offset-[3px] transition-[text-decoration-color] duration-(--motion-fast) group-hover/tile:decoration-current after:absolute after:inset-0 focus-visible:outline-none after:focus-visible:outline-2 after:focus-visible:outline-offset-4 after:focus-visible:outline-ink"
            >
              {book.title}
            </Link>
            <Arrow className="-mr-4 ml-1 inline size-3 -translate-x-1 align-[-0.05em] opacity-0 transition-[opacity,translate] duration-(--motion-fast) ease-page group-hover/tile:translate-x-0 group-hover/tile:opacity-100" />
          </h3>
          <p className="line-clamp-1 text-[0.8125rem] text-ink-muted" title={book.authorNames}>
            {book.authorNames}
          </p>
        </div>
        <p className="mt-1.5 text-[0.6875rem] font-medium tracking-[0.03em] text-ink-muted uppercase">
          <T k={`format.${book.format}`} /> · <T k={`bookLang.${book.language}`} />
        </p>
        {book.ratingCount > 0 && (
          <div className="mt-1 text-xs">
            <RatingStars rating={book.ratingAvg} count={book.ratingCount} />
          </div>
        )}

        <EditorialPrice book={book} />
      </div>
    </article>
  );
}
