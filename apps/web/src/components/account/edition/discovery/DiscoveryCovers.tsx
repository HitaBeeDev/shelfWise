"use client";

import { BookCover } from "@/components/shop/BookCover/BookCover";
import { Link } from "@/i18n/client/Link";
import { routes } from "@/lib/routes";
import { cn } from "@/lib/utils";

import { COVER_SIZE } from "./discovery.constants";
import type { Feature } from "./discovery.types";
import { quietProps } from "./quietProps";
import type { DiscoveryCarouselState } from "./useDiscoveryCarousel";
import { useSwipe } from "./useSwipe";

export function DiscoveryCovers({
  features,
  carousel: { index, go, stateOf },
}: {
  features: Feature[];
  carousel: DiscoveryCarouselState;
}) {
  const swipe = useSwipe((d) => go(index + (d === "next" ? 1 : -1), d));
  return (
    // The covers, stacked; a swipe here turns the page.
    <div
      style={{ gridArea: "cover" }}
      {...swipe}
      className={cn("group/cover relative touch-pan-y self-center", COVER_SIZE)}
    >
      {features.map(({ book }, i) => {
        const state = stateOf(i);
        return (
          <div
            key={book.id}
            data-ed-cover=""
            data-state={state}
            {...quietProps(state)}
            className={cn("absolute inset-0", state === "off" && "invisible")}
          >
            <Link
              href={routes.book(book.slug)}
              tabIndex={-1}
              aria-hidden
              draggable={false}
              className="absolute inset-0 block transition-[translate] duration-(--motion-standard) ease-page group-hover/cover:-translate-y-[5px]"
            >
              <BookCover
                title={book.title}
                authorNames={book.authorNames}
                coverId={book.coverId}
                imageUrl={book.coverUrl}
                genreSlug={book.genre.slug}
                fit="contain"
                sizes="(min-width: 1024px) 240px, 40vw"
                className="absolute inset-0 aspect-auto h-full [&_img]:drop-shadow-[0_2px_3px_rgb(0_0_0/0.22),0_18px_28px_rgb(0_0_0/0.24)]"
              />
            </Link>
          </div>
        );
      })}
    </div>
  );
}
