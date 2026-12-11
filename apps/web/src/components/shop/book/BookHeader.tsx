import type { BookDetail } from "@shelfwise/shared";

import { AwardHighlight } from "@/components/shop/book/Awards/AwardHighlight";
import { BookByline } from "@/components/shop/book/BookByline";
import { SeriesEyebrow } from "@/components/shop/book/SeriesLine/SeriesEyebrow";
import { RatingStars } from "@/components/shop/RatingStars";
import type { TFunction } from "@/i18n/messages/messages.types";

interface BookHeaderProps {
  book: BookDetail;
  t: TFunction;
}

export function BookHeader({ book, t }: BookHeaderProps) {
  return (
    <header className="grid gap-2">
      {book.series && <SeriesEyebrow series={book.series} />}
      <h1
        lang={book.language}
        className="font-serif text-4xl leading-tight tracking-tight text-balance sm:text-5xl"
      >
        {book.title}
      </h1>
      {book.subtitle && (
        <p lang={book.language} className="font-serif text-xl text-ink-muted">
          {book.subtitle}
        </p>
      )}
      <BookByline contributors={book.authors} t={t} />
      {book.ratingCount > 0 && (
        <a
          href="#reviews"
          className="justify-self-start rounded-xs hover:underline focus-visible:outline-2 focus-visible:outline-ring"
        >
          <RatingStars rating={book.ratingAvg} count={book.ratingCount} />
        </a>
      )}
      <AwardHighlight awards={book.awards} />
    </header>
  );
}
