import { BookCover } from "@/components/shop/BookCover/BookCover";
import { Link } from "@/i18n/client/Link";
import { routes } from "@/lib/routes";
import { cn } from "@/lib/utils";

import type { Pick } from "../home-data/home-data.types";
import { quiet } from "../stacked-pager/quiet";
import type { State } from "../stacked-pager/stacked-pager.types";

/** Every cover sits stacked in one cell, so the section's height never moves. */
export function ClubCovers({ picks, stateOf }: { picks: Pick[]; stateOf: (i: number) => State }) {
  return (
    <div data-scroll="lift" data-scroll-delay={120} className="relative w-full">
      <div className="group/cover relative mx-auto aspect-[2/3] w-[min(72%,22rem)] lg:w-[min(100%,calc(min(56dvh,33rem)/1.5))]">
        {picks.map(({ book }, i) => {
          const state = stateOf(i);
          return (
            <div
              key={book.id}
              data-club-cover=""
              data-state={state}
              {...quiet(state)}
              className={cn("absolute inset-0", state === "off" && "invisible")}
            >
              <Link
                href={routes.book(book.slug)}
                tabIndex={-1}
                aria-hidden
                className="absolute inset-0 block origin-bottom transition-[translate,scale] duration-[250ms] ease-page group-hover/cover:-translate-y-1 group-hover/cover:scale-[1.015] motion-reduce:scale-100!"
              >
                <BookCover
                  title={book.title}
                  authorNames={book.authorNames}
                  coverId={book.coverId}
                  imageUrl={book.coverUrl}
                  genreSlug={book.genre.slug}
                  fit="contain"
                  sizes="(min-width: 1024px) 360px, 72vw"
                  className="absolute inset-0 aspect-auto h-full [&_img]:drop-shadow-[0_2px_3px_rgb(0_0_0/0.25),0_28px_40px_rgb(0_0_0/0.28)]"
                />
              </Link>
            </div>
          );
        })}
      </div>
    </div>
  );
}
