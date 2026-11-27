import type { GenreTree } from "@shelfwise/shared";

import { Skeleton, SkeletonGroup } from "@/components/ui/Skeleton";
import { GenreName, Link, T } from "@/i18n/client";
import { coverColour } from "@/lib/cover-colour";
import { routes } from "@/lib/routes";
import { cn } from "@/lib/utils";

/** Sub-genres as bookcloth-coloured tiles (same colour as their fallback covers). */
export function GenreTiles({ tree, className }: { tree: GenreTree; className?: string }) {
  const genres = tree.flatMap((parent) => parent.children).filter((g) => g.bookCount > 0);
  return (
    <ul className={cn("grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6", className)}>
      {genres.map((genre) => (
        <li key={genre.id}>
          <Link
            href={routes.genre(genre.slug)}
            className={cn(
              "group flex h-28 flex-col justify-between rounded-md p-4 text-cover-text shadow-book",
              "transition-transform duration-200 ease-page hover:-translate-y-0.5 motion-reduce:transition-none",
              "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring",
              coverColour(genre.slug),
            )}
          >
            <span className="h-px w-8 bg-cover-text/60" aria-hidden />
            <span>
              <span className="block font-serif text-lg leading-tight">
                <GenreName slug={genre.slug} name={genre.name} />
              </span>
              <span className="text-xs opacity-80">
                {genre.bookCount === 1 ? (
                  <T k="books.count.one" />
                ) : (
                  <T k="books.count.other" vars={{ count: genre.bookCount }} />
                )}
              </span>
            </span>
          </Link>
        </li>
      ))}
    </ul>
  );
}

export function GenreTilesSkeleton() {
  return (
    <SkeletonGroup
      label={<T k="nav.genres.loading" />}
      className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6"
    >
      {Array.from({ length: 6 }, (_, i) => (
        <Skeleton key={i} className="h-28 rounded-md" />
      ))}
    </SkeletonGroup>
  );
}
