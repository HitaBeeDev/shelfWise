"use client";

import { useState } from "react";

import { useBookshelf } from "@/components/bookshelf/use-bookshelf";
import { BookCover } from "@/components/shop/BookCover";
import { Arrow } from "@/components/shop/home/Arrow";
import { useWishlist } from "@/components/shop/wishlist/use-wishlist";
import { Link, useT } from "@/i18n/client";
import { routes } from "@/lib/routes";
import { cn } from "@/lib/utils";

import { savedBooks, type ShelfBook, shelfBooks } from "./edition-data";
import { RollingValue } from "./EditionMotion";
import { EditionLink, SectionLabel } from "./EditionParts";

/** The library's room: midnight with warm ivory type (13:1), the same in both themes. */
export const LIBRARY_FIELD = "bg-[#202940] text-[#f3f0e7]";

/**
 * ★ Your personal library: the edition's lead story, on midnight.
 *
 * Empty, it is an invitation ("THE NEXT / chapter.") with the way into the catalog.
 * As soon as the reader saves a book or puts one on their bookshelf it becomes their
 * shelf: up to six real covers standing on one ivory line, newest first, never
 * overlapping, each at its own 2:3. Beside it, the real counts in large regular
 * numerals, and the ways to the full wishlist and bookshelf. Every change is the
 * wishlist's and bookshelf's own cached queries changing: a heart tapped anywhere (the
 * discovery panel too) shows here at once, and a newly saved cover is unmasked into
 * its place.
 */
export function LibraryPanel({ stage, n }: { stage: "new" | "returning"; n: number }) {
  const t = useT();
  const wishlist = useWishlist();
  const shelf = useBookshelf();
  const pending = wishlist.query.isPending || shelf.query.isPending;
  const failed = wishlist.query.isError && shelf.query.isError;

  return (
    <section
      aria-labelledby="ed-library-title"
      className={cn(
        LIBRARY_FIELD,
        "@container relative grid content-start gap-5 p-6 sm:p-8 lg:min-h-[clamp(23rem,50dvh,28rem)]",
      )}
    >
      <SectionLabel n={n} tone="light">
        {t("edition.library.label")}
      </SectionLabel>
      {pending ? (
        <LibrarySkeleton />
      ) : failed ? (
        <div className="grid content-start gap-4">
          <h2 id="ed-library-title" className="font-editorial text-[2.5rem] leading-none italic">
            {t("edition.library.errorTitle")}
          </h2>
          <p className="max-w-sm text-[#f3f0e7]/75">{t("edition.loadError")}</p>
          <button
            type="button"
            onClick={() => {
              void wishlist.query.refetch();
              void shelf.query.refetch();
            }}
            className="justify-self-start border-b-2 border-current pb-0.5 text-sm font-semibold uppercase focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-current"
          >
            {t("edition.retry")}
          </button>
        </div>
      ) : (
        <LibraryBody
          stage={stage}
          books={shelfBooks(wishlist.lists, shelf.query.data?.entries ?? [])}
          saved={wishlist.query.isError ? null : savedBooks(wishlist.lists).length}
          shelved={shelf.query.isError ? null : (shelf.query.data?.entries.length ?? 0)}
        />
      )}
    </section>
  );
}

/**
 * Mounted once the data is in, so it knows which covers were there when the reader
 * arrived: any cover added after that (a heart tapped in the discovery panel) is the
 * one that gets the entrance.
 */
function LibraryBody({
  stage,
  books,
  saved,
  shelved,
}: {
  stage: "new" | "returning";
  books: ShelfBook[];
  saved: number | null;
  shelved: number | null;
}) {
  const t = useT();
  const [arrived] = useState(() => new Set(books.map((b) => b.key)));
  const empty = books.length === 0;

  return (
    <div
      className={cn(
        "grid gap-x-8 gap-y-5",
        empty ? "@xl:grid-cols-[minmax(0,1fr)_auto]" : "@3xl:grid-cols-[minmax(0,1fr)_auto]",
      )}
    >
      <div className="grid min-w-0 content-start gap-4">
        <h2
          id="ed-library-title"
          className={cn(
            empty
              ? "text-[clamp(2.375rem,1.4rem+2.8vw,3.625rem)]"
              : "text-[clamp(2rem,1.4rem+1.6vw,2.75rem)]",
            // After the size: tailwind-merge drops a line height that comes before one.
            "leading-[0.86] tracking-[-0.045em]",
          )}
        >
          <span className="block font-black uppercase">
            {t(empty ? "edition.library.emptyLine1" : "edition.library.line1")}
          </span>
          <em className="block pb-[0.1em] font-editorial text-[1.1em] font-normal tracking-[0] italic">
            {t(empty ? "edition.library.emptyLine2" : "edition.library.line2")}
            <span className="text-vermilion">.</span>
          </em>
        </h2>
        {empty ? (
          <>
            <p className="max-w-sm text-base leading-snug text-[#f3f0e7]/80">
              {t(stage === "new" ? "edition.library.emptyNew" : "edition.library.empty")}
            </p>
            <EditionLink href={routes.books()} className="text-lime">
              {t("edition.library.explore")}
            </EditionLink>
          </>
        ) : (
          <Shelf books={books} arrived={arrived} />
        )}
      </div>

      <dl
        className={cn(
          "grid grid-cols-2 content-start gap-x-6 gap-y-4 border-t border-[#f3f0e7]/25 pt-4",
          empty
            ? "@xl:min-w-40 @xl:grid-cols-1 @xl:border-t-0 @xl:border-l @xl:pt-0 @xl:pl-8"
            : "@3xl:min-w-40 @3xl:grid-cols-1 @3xl:border-t-0 @3xl:border-l @3xl:pt-0 @3xl:pl-8",
        )}
      >
        <Count
          value={saved}
          label={t("edition.library.saved")}
          href={routes.accountWishlist()}
          link={t("edition.library.toWishlist")}
        />
        <Count
          value={shelved}
          label={t("edition.library.shelved")}
          href={routes.accountBookshelf()}
          link={t("edition.library.toBookshelf")}
        />
      </dl>
    </div>
  );
}

function Count({
  value,
  label,
  href,
  link,
}: {
  value: number | null;
  label: string;
  href: string;
  link: string;
}) {
  return (
    <div className="grid content-start gap-1">
      <dt className="order-2 text-sm text-[#f3f0e7]/80">{label}</dt>
      <dd className="order-1 text-[clamp(2.5rem,2rem+1.4vw,3.25rem)] leading-[0.9] font-normal tracking-[-0.04em] tabular-nums">
        {/* A count that couldn't be loaded is a dash, never a zero; a zero is just 0. */}
        <RollingValue
          value={value === null ? "–" : String(value)}
          label={value === null ? "" : String(value)}
        />
      </dd>
      <dd className="order-3 pt-1">
        <Link
          href={href}
          className="group/to inline-flex items-center gap-1.5 text-xs font-semibold text-[#f3f0e7]/85 uppercase hover:text-[#f3f0e7] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-current"
        >
          {link}
          <Arrow className="size-3 transition-[translate] duration-(--motion-fast) ease-page group-hover/to:translate-x-(--hover-nudge)" />
        </Link>
      </dd>
    </div>
  );
}

/** A short shelf exhibits its books larger; a full one fits six on a laptop. */
function coverWidth(count: number) {
  if (count <= 2) return "w-[clamp(6.5rem,19cqw,10rem)]";
  if (count <= 4) return "w-[clamp(6rem,15cqw,8.75rem)]";
  return "w-[clamp(5.25rem,13cqw,7.75rem)]";
}

const STATUS_KEY = {
  WANT_TO_READ: "shelfStatus.WANT_TO_READ",
  READING: "shelfStatus.READING",
  READ: "shelfStatus.READ",
} as const;

/**
 * The shelf itself: covers standing on one line, bottom-aligned, the newest on the left.
 * It scrolls sideways when the panel is narrow (touch: swipe), so no cover is cut or
 * squeezed. Hover or keyboard focus lifts a cover 5px and brings up its title, author
 * and what can be done with it; on touch screens those words are always there.
 */
function Shelf({ books, arrived }: { books: ShelfBook[]; arrived: Set<string> }) {
  const t = useT();
  const wishlist = useWishlist();
  return (
    <ul
      aria-label={t("edition.library.shelfLabel")}
      className={cn(
        "-mx-6 flex snap-x items-end gap-4 overflow-x-auto px-6 pt-2 pb-1 sm:-mx-8 sm:px-8 @lg:gap-5",
        "[scrollbar-width:none] [&::-webkit-scrollbar]:hidden",
      )}
    >
      {books.map((b) => (
        <li
          key={b.key}
          data-ed-new={arrived.has(b.key) ? undefined : ""}
          className={cn(
            "group/book relative grid shrink-0 snap-start content-end gap-2",
            coverWidth(books.length),
          )}
        >
          <div className="relative border-b-2 border-[#f3f0e7] pb-0">
            {b.book ? (
              <Link
                href={routes.book(b.book.slug)}
                className="block transition-[translate] duration-[240ms] ease-page group-focus-within/book:-translate-y-[5px] group-hover/book:-translate-y-[5px] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#f3f0e7] motion-reduce:translate-y-0!"
              >
                <span className="sr-only">
                  {b.title}, {b.authorNames}
                </span>
                <BookCover
                  title={b.title}
                  authorNames={b.authorNames}
                  coverId={b.book.coverId}
                  imageUrl={b.book.coverUrl}
                  genreSlug={b.book.genre.slug}
                  sizes="124px"
                  coverSize="M"
                />
              </Link>
            ) : (
              <div className="transition-[translate] duration-[240ms] ease-page group-hover/book:-translate-y-[5px] motion-reduce:translate-y-0!">
                <BookCover title={b.title} authorNames={b.authorNames} sizes="124px" />
              </div>
            )}
            {b.source === "wishlist" && b.book && (
              <button
                type="button"
                onClick={() => b.book && wishlist.unsave(b.book)}
                aria-label={t("heart.remove", { title: b.title })}
                className={cn(
                  "absolute top-1.5 right-1.5 grid size-7 place-items-center bg-[#f3f0e7] text-[#171714] shadow-book",
                  "transition-[opacity,translate] duration-[240ms] ease-page focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-lime",
                  "[@media(hover:hover)]:opacity-0 [@media(hover:hover)]:group-focus-within/book:-translate-y-[5px] [@media(hover:hover)]:group-focus-within/book:opacity-100 [@media(hover:hover)]:group-hover/book:-translate-y-[5px] [@media(hover:hover)]:group-hover/book:opacity-100",
                )}
              >
                <svg aria-hidden viewBox="0 0 16 16" className="size-3.5">
                  <path
                    d="M4 4l8 8M12 4l-8 8"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="square"
                  />
                </svg>
              </button>
            )}
          </div>
          <div
            aria-hidden={b.book ? true : undefined}
            className="grid min-h-[3.25rem] content-start gap-0.5 text-xs transition-[opacity,translate] duration-[240ms] ease-page [@media(hover:hover)]:translate-y-1 [@media(hover:hover)]:opacity-0 [@media(hover:hover)]:group-focus-within/book:translate-y-0 [@media(hover:hover)]:group-focus-within/book:opacity-100 [@media(hover:hover)]:group-hover/book:translate-y-0 [@media(hover:hover)]:group-hover/book:opacity-100"
          >
            <span className="line-clamp-1 font-editorial text-[0.9375rem] leading-tight italic">
              {b.title}
            </span>
            <span className="line-clamp-1 text-[#f3f0e7]/75">{b.authorNames}</span>
            <span className="font-semibold text-lime uppercase">
              {b.status
                ? t(STATUS_KEY[b.status])
                : t(
                    b.source === "wishlist"
                      ? "edition.library.tagSaved"
                      : "edition.library.tagShelf",
                  )}
            </span>
          </div>
        </li>
      ))}
    </ul>
  );
}

function LibrarySkeleton() {
  return (
    <div aria-hidden className="grid gap-5">
      <span className="h-14 w-2/3 bg-[#f3f0e7]/10" />
      <span className="h-14 w-1/2 bg-[#f3f0e7]/10" />
      <span className="h-4 w-1/3 bg-[#f3f0e7]/10" />
    </div>
  );
}
