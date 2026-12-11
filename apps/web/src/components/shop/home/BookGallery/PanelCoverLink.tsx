"use client";

import { type MouseEvent, ViewTransition } from "react";

import { BookCover } from "@/components/shop/BookCover/BookCover";
import { Link } from "@/i18n/client/Link";
import { routes } from "@/lib/routes";
import { cn } from "@/lib/utils";

import type { Entry } from "./BookGallery.types";

interface PanelCoverLinkProps {
  book: Entry["book"];
  position: number;
  ranked: boolean;
  on: boolean;
  onPress: () => void;
  onClick: (e: MouseEvent) => void;
}

/**
 * The cover's frame (artwork only), always the 2:3 cover itself. Open (and on phones): the
 * left, up to 46%, centred in the body's height. At rest: the top of the centred cover +
 * caption group.
 */
export function PanelCoverLink({
  book,
  position,
  ranked,
  on,
  onPress,
  onClick,
}: PanelCoverLinkProps) {
  const cover = (
    <BookCover
      title={book.title}
      authorNames={book.authorNames}
      coverId={book.coverId}
      imageUrl={book.coverUrl}
      genreSlug={book.genre.slug}
      priority={!ranked && position < 3}
      fit="contain"
      className="absolute inset-0 aspect-auto h-full"
      sizes="(min-width: 1024px) 260px, 40vw"
    />
  );
  return (
    <Link
      href={routes.book(book.slug)}
      data-cover=""
      onPointerDown={onPress}
      onClick={onClick}
      className={cn(
        "absolute left-4 rounded-xs",
        "transition-[top,left,right,bottom] delay-[50ms] duration-(--motion-cover) ease-page",
        "focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-current",
        "top-[calc((100cqh_-_var(--open-h))/2)] right-[calc(100cqw_-_1rem_-_var(--open-w))] bottom-[calc((100cqh_-_var(--open-h))/2)]",
        !on &&
          "lg:top-(--top) lg:right-3 lg:bottom-[calc(100cqh_-_var(--top)_-_var(--cover-h))] lg:left-3",
      )}
    >
      <span
        data-art=""
        className={cn(
          "absolute inset-0 block origin-bottom transition-[translate,scale] duration-(--motion-standard) ease-page",
          !on &&
            "motion-reduce:scale-100! lg:group-focus-within/panel:-translate-y-(--hover-lift) lg:group-focus-within/panel:scale-[1.025] lg:group-hover/panel:-translate-y-(--hover-lift) lg:group-hover/panel:scale-[1.025]",
        )}
      >
        {ranked ? (
          <span
            data-scroll="art"
            data-scroll-delay={120 + position * 35}
            className="absolute inset-0 block"
          >
            {cover}
          </span>
        ) : (
          // Only the Edit's covers morph onto the book page: a book can be in both
          // sections, and a shared transition name must be unique.
          <ViewTransition name={`cover-${book.slug}`} share="morph" default="none">
            <span className="absolute inset-0 block">{cover}</span>
          </ViewTransition>
        )}
      </span>
      <span className="sr-only">{`${book.title}, ${book.authorNames}`}</span>
    </Link>
  );
}
