import type { Collection } from "@shelfwise/shared";

import { BookCover } from "@/components/shop/BookCover";
import { shelfBooks } from "@/components/shop/collections/collection-labels";
import { Shelf } from "@/components/shop/Shelf";
import { Link, T } from "@/i18n/client";
import { routes } from "@/lib/routes";
import { getCollections } from "@/lib/server-api";
import { cn } from "@/lib/utils";

/**
 * Each tile has its own personality: a tone, a place on the grid and a way of laying out
 * its covers. In homepage order; a fifth collection and beyond reuse the last styles.
 */
const TILES = [
  {
    tone: "bg-olive-soft",
    place: "lg:col-span-7 lg:row-span-2 min-h-[26rem] lg:min-h-[36rem]",
    covers: 5,
    layout: "fan",
  },
  {
    tone: "bg-apricot",
    place: "lg:col-span-5 min-h-[12rem] sm:min-h-[17rem]",
    covers: 3,
    layout: "stack",
  },
  {
    tone: "bg-bronze-soft",
    place: "lg:col-span-5 min-h-[12rem] sm:min-h-[17rem]",
    covers: 3,
    layout: "stack",
  },
  {
    tone: "bg-accent-soft",
    place: "lg:col-span-12 min-h-[12rem] sm:min-h-[17rem]",
    covers: 6,
    layout: "row",
  },
] as const;

type Tile = (typeof TILES)[number];

const covered = (b: { coverId: number | null; coverUrl: string | null }) =>
  b.coverId !== null || b.coverUrl !== null;

/** The covers of one tile, laid out its own way; they part slightly on hover. */
function Covers({ collection, tile }: { collection: Collection; tile: Tile }) {
  const books = shelfBooks(collection.books, 12)
    .map((b) => b.book)
    .filter(covered)
    .slice(0, tile.covers);
  const cover = (b: (typeof books)[number], sizes: string) => (
    <BookCover
      title={b.title}
      authorNames={b.authorNames}
      coverId={b.coverId}
      imageUrl={b.coverUrl}
      genreSlug={b.genre.slug}
      sizes={sizes}
    />
  );

  if (tile.layout === "fan") {
    const mid = (books.length - 1) / 2;
    return (
      <span aria-hidden className="absolute inset-x-0 bottom-[-6%] flex justify-center">
        {books.map((b, i) => {
          const offset = i - mid;
          return (
            <span
              key={b.id}
              style={{
                rotate: `${offset * 6}deg`,
                translate: `0 ${Math.abs(offset) * 14}px`,
                zIndex: 10 - Math.abs(Math.round(offset)),
              }}
              className="-mx-[4%] w-[30%] max-w-[13rem] origin-bottom transition-[rotate,translate] duration-500 ease-emphasis group-hover:[translate:0_-10px] motion-reduce:transition-none"
            >
              {cover(b, "(min-width: 1024px) 208px, 30vw")}
            </span>
          );
        })}
      </span>
    );
  }

  if (tile.layout === "stack") {
    return (
      <span
        aria-hidden
        className="absolute right-[5%] bottom-[-14%] hidden w-[44%] items-end sm:flex"
      >
        {books.map((b, i) => (
          <span
            key={b.id}
            style={{ zIndex: books.length - i }}
            className={cn(
              "w-1/2 shrink-0 transition-transform duration-500 ease-emphasis motion-reduce:transition-none",
              i > 0 && "-ml-[22%]",
              i === 0 && "group-hover:-translate-y-3",
              i === 1 && "translate-y-3 group-hover:translate-x-3",
              i === 2 && "translate-y-6 group-hover:translate-x-6",
            )}
          >
            {cover(b, "(min-width: 1024px) 150px, 26vw")}
          </span>
        ))}
      </span>
    );
  }

  return (
    <span
      aria-hidden
      className="absolute right-[4%] bottom-[-18%] hidden w-[56%] items-end gap-3 sm:flex"
    >
      {books.map((b, i) => (
        <span
          key={b.id}
          style={{ transitionDelay: `${i * 40}ms` }}
          className="w-1/6 transition-transform duration-500 ease-emphasis group-hover:-translate-y-4 motion-reduce:transition-none"
        >
          {cover(b, "(min-width: 1024px) 130px, 12vw")}
        </span>
      ))}
    </span>
  );
}

/**
 * ★ The staff's collections as an editorial bento: one large tile and three of different
 * shapes, each its own colour and cover arrangement. Every tile is one link to the
 * collection page.
 */
export async function CollectionsBento() {
  const { items } = await getCollections();
  const collections = items.filter((c) => c.books.some((b) => covered(b.book))).slice(0, 4);
  if (collections.length === 0) return null;

  return (
    <Shelf
      eyebrow={<T k="home.collections.eyebrow" />}
      title={<T k="home.collections.title" />}
      headingId="shelf-collections"
    >
      <ul className="grid gap-4 lg:grid-cols-12">
        {collections.map((c, i) => {
          const tile = TILES[i] ?? TILES[TILES.length - 1]!;
          return (
            <li key={c.slug} className={cn("flex", tile.place)}>
              <Link
                href={routes.collection(c.slug)}
                className={cn(
                  "group relative isolate flex w-full flex-col overflow-hidden rounded-md p-7 sm:p-9",
                  "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring",
                  tile.tone,
                )}
              >
                <span
                  className={cn(
                    "relative z-20 grid gap-2",
                    i === 0 ? "max-w-[22rem]" : "max-w-[15rem]",
                  )}
                >
                  <span className="text-sm text-ink-muted">
                    <T k={`collection.kind.${c.kind}`} />
                  </span>
                  <span
                    className={cn(
                      "font-serif leading-[1.05] text-balance text-ink",
                      i === 0 ? "text-headline" : "text-title",
                    )}
                  >
                    {c.title}
                  </span>
                  {c.description && (
                    <span className="max-w-[18rem] text-sm text-pretty text-ink-muted">
                      {c.description}
                    </span>
                  )}
                  <span className="mt-2 inline-flex items-center gap-1.5 text-sm font-medium text-ink">
                    <T k="home.collections.count" vars={{ count: c.books.length }} />
                    <span
                      aria-hidden
                      className="transition-transform duration-(--motion-hover) ease-emphasis group-hover:translate-x-1"
                    >
                      →
                    </span>
                  </span>
                </span>
                <Covers collection={c} tile={tile} />
              </Link>
            </li>
          );
        })}
      </ul>
    </Shelf>
  );
}
