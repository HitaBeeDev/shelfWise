"use client";

import { RatingStars } from "@/components/shop/RatingStars";
import { useT } from "@/i18n/client/use-t";

import type { Entry } from "./BookGallery.types";
import { Item } from "./Item";

/** Title, author, the bookseller's note, the edition, and (Index only) the rating. */
export function PanelSummary({
  book,
  note,
  ranked,
}: {
  book: Entry["book"];
  note: Entry["note"];
  ranked: boolean;
}) {
  const t = useT();
  return (
    <>
      <Item k={0} className="grid gap-1.5">
        <p
          aria-hidden
          data-fit-title=""
          className="line-clamp-3 text-[clamp(1.25rem,0.9rem+0.6vw,1.625rem)] leading-[1.04] font-extrabold tracking-[-0.025em] text-balance hyphens-auto"
          lang={book.language}
        >
          {book.title}
        </p>
        <p
          aria-hidden
          data-fit-author=""
          title={book.authorNames}
          className="line-clamp-2 text-sm font-medium opacity-85"
        >
          {book.authorNames}
        </p>
      </Item>
      {note && (
        <Item k={1}>
          <p
            data-fit-note=""
            className="relative line-clamp-3 pl-5 font-editorial text-[1.0625rem] leading-snug italic"
          >
            <span
              aria-hidden
              className="absolute top-[-0.12em] left-0 font-editorial text-[2.1rem] leading-none not-italic opacity-60"
            >
              &ldquo;
            </span>
            {note}
          </p>
        </Item>
      )}
      <Item k={note ? 2 : 1}>
        <p
          data-fit-format=""
          className="text-[0.6875rem] font-semibold tracking-[0.02em] uppercase opacity-85"
        >
          {t(`format.${book.format}`)} · {t(`bookLang.${book.language}`)} ·{" "}
          {t("home.edit.pages", { pages: book.pages })}
        </p>
      </Item>
      {ranked && book.ratingCount > 0 && (
        <Item k={2} className="text-xs [&_*]:text-current">
          <RatingStars rating={book.ratingAvg} count={book.ratingCount} />
        </Item>
      )}
    </>
  );
}
