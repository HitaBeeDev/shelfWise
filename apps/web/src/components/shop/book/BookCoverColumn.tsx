import type { BookDetail } from "@shelfwise/shared";

import { CoverZoom } from "@/components/shop/book/CoverZoom";
import { ReadOnline } from "@/components/shop/book/ReadOnline";
import type { TFunction } from "@/i18n/messages/messages.types";
import { openLibraryIsbnUrl } from "@/lib/routes";

interface BookCoverColumnProps {
  book: BookDetail;
  t: TFunction;
}

export function BookCoverColumn({ book, t }: BookCoverColumnProps) {
  return (
    <div className="grid content-start gap-2">
      <CoverZoom
        title={book.title}
        authorNames={book.authorNames}
        coverId={book.coverId}
        coverUrl={book.coverUrl}
        genreSlug={book.genre.slug}
        morphName={`cover-${book.slug}`}
      />
      {book.coverId && !book.coverUrl && (
        <p className="text-center text-xs text-ink-muted">
          {t("bookPage.coverFrom")}{" "}
          <a
            href={openLibraryIsbnUrl(book.isbn)}
            rel="noopener"
            className="underline underline-offset-2 hover:text-ink"
          >
            Open Library
          </a>
        </p>
      )}
      <ReadOnline value={book.readOnline} title={book.title} />
    </div>
  );
}
