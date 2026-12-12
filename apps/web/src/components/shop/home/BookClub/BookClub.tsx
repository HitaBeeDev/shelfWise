"use client";

import { useT } from "@/i18n/client/use-t";

import type { Pick } from "../home-data/home-data.types";
import { useStackedPager } from "../stacked-pager/use-stacked-pager";
import { LEAVE_MS, PAGES } from "./book-club.constants";
import { BOOK_CLUB_CSS } from "./book-club-css";
import { ClubExhibit } from "./ClubExhibit";
import { ClubHeadline } from "./ClubHeadline";
import { ClubKicker } from "./ClubKicker";
import { ClubPickInfo } from "./ClubPickInfo";

interface BookClubProps {
  picks: Pick[];
  collectionHref: string;
  collectionCount: number;
}

/**
 * Every pick is rendered stacked in the same two cells, so the section's height never
 * moves and each Add to cart belongs to its own book.
 */
export function BookClub({ picks, collectionHref, collectionCount }: BookClubProps) {
  const t = useT();
  const total = picks.length;
  const pager = useStackedPager(total, LEAVE_MS);
  const { index, turned } = pager;
  const current = picks[index]!;

  return (
    <section
      aria-labelledby="feature-title"
      data-club=""
      data-dir={pager.dir}
      style={{ backgroundColor: PAGES[index % PAGES.length] }}
      className="relative overflow-hidden text-ink transition-[background-color] duration-(--motion-layout) ease-page"
    >
      <style href="book-club" precedence="default">
        {BOOK_CLUB_CSS}
      </style>
      <div className="relative mx-auto grid w-full max-w-shell gap-8 px-6 py-14 md:px-12 lg:gap-10 lg:py-16 xl:px-16">
        <ClubKicker />
        {/* Three pieces on one grid. Phones read them in order (headline, the exhibit
            with its controls, the chosen book); from 1024px the headline and the book
            stack on the left seven columns and the exhibit takes the right five. */}
        <div className="grid grid-cols-[minmax(0,1fr)] gap-x-5 gap-y-8 lg:grid-cols-12 lg:gap-y-7">
          <ClubHeadline collectionCount={collectionCount} />
          <ClubExhibit picks={picks} pager={pager} />
          {/* Only the current pick is visible and reachable. */}
          <div
            data-scroll="fade"
            data-scroll-delay={220}
            className="grid border-t-2 border-ink pt-5 lg:col-span-7 lg:row-start-2 lg:self-start"
          >
            {picks.map((pick, i) => (
              <ClubPickInfo
                key={pick.book.id}
                pick={pick}
                position={i}
                total={total}
                state={pager.stateOf(i)}
                collectionHref={collectionHref}
                collectionCount={collectionCount}
              />
            ))}
          </div>
        </div>
      </div>
      <p aria-live="polite" className="sr-only">
        {turned
          ? t("home.club.now", {
              n: index + 1,
              total,
              title: current.book.title,
              author: current.book.authorNames,
            })
          : ""}
      </p>
    </section>
  );
}
