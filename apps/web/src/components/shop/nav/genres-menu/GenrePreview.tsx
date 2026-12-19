import type { CSSProperties } from "react";

import { BookCover } from "@/components/shop/BookCover/BookCover";
import type { State } from "@/components/shop/home/stacked-pager/stacked-pager.types";
import { GenreName } from "@/i18n/client/GenreName";
import { Link } from "@/i18n/client/Link";
import { T } from "@/i18n/client/T";
import { routes } from "@/lib/routes";
import { cn } from "@/lib/utils";

import { Arrow } from "../../home/Arrow";
import type { MenuGenre } from "./genres-menu.types";
import { usePreviewBooks } from "./use-preview-books";

export function GenrePreview({
  genre,
  seen,
  state,
}: {
  genre: MenuGenre;
  /** The menu has been opened. */
  seen: boolean;
  state: State;
}) {
  const shown = state === "on" || state === "in";
  const books = usePreviewBooks(genre.slug, seen && shown);
  return (
    <div
      data-gm-prev=""
      data-state={state}
      {...(shown ? {} : { "aria-hidden": true, inert: true })}
      className={cn(
        "col-start-1 row-start-1 grid content-between gap-4 p-5",
        state === "off" && "invisible",
      )}
    >
      <p
        data-gm-title=""
        className="font-editorial text-[clamp(1.625rem,1.2rem+0.8vw,2.125rem)] leading-[0.95] text-balance italic"
      >
        <GenreName slug={genre.slug} name={genre.name} />
      </p>
      {books.length > 0 ? (
        <div className="flex h-[9.5rem] items-end gap-3">
          {books.map((book, k) => (
            <span
              key={book.id}
              data-gm-cover=""
              style={{ "--k": k } as CSSProperties}
              className="relative block aspect-[2/3] h-full"
            >
              <BookCover
                title={book.title}
                authorNames={book.authorNames}
                coverId={book.coverId}
                imageUrl={book.coverUrl}
                genreSlug={book.genre.slug}
                fit="contain"
                coverSize="M"
                sizes="96px"
                className="absolute inset-0 aspect-auto h-full"
              />
            </span>
          ))}
        </div>
      ) : (
        <div className="h-[9.5rem]" />
      )}
      <div data-gm-foot="" className="grid gap-2 border-t border-[#171714]/30 pt-3">
        {/* No count: the shelves are Open Library's (D11); the shop's saved books
            would be a misleading number here. */}
        <Link
          href={routes.genre(genre.slug)}
          className="group/go inline-flex items-center gap-2 justify-self-start text-[0.8125rem] font-bold tracking-[0.02em] uppercase focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#171714]"
        >
          <T k="nav.genres.explore" />
          <span className="sr-only">
            {": "}
            <GenreName slug={genre.slug} name={genre.name} />
          </span>
          <Arrow className="size-3.5 transition-[translate] duration-(--motion-fast) ease-page group-hover/go:translate-x-1" />
        </Link>
      </div>
    </div>
  );
}
