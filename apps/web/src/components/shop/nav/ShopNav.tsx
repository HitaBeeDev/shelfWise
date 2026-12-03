import type { ProductSummary } from "@shelfwise/shared";
import { Suspense } from "react";

import { GenreName, Landmark, Link, T } from "@/i18n/client";
import type { MessageKey } from "@/i18n/messages";
import { routes } from "@/lib/routes";
import { getBooks, getCollections, getGenreTree } from "@/lib/server-api";

import { BookCover } from "../BookCover";
import { Arrow } from "../home/Arrow";
import { GenresMenu, type MenuGroup } from "./GenresMenu";
import { navFeatureClass, navItemClass, navItemIndicator } from "./nav-styles";
import { NavDisclosure } from "./NavDisclosure";
import { NavLink } from "./NavLink";

/** The menus' buttons share the links' indicator instead of a grey box. */
const menuButton = `${navItemIndicator} gap-1 hover:bg-transparent aria-expanded:bg-transparent`;

/** Fixed ways in: each is a real catalog query or a homepage section. */
const DISCOVER_LINKS = [
  { href: `${routes.books()}?sort=added`, label: "nav.newArrivals" },
  { href: `${routes.home()}#moods`, label: "nav.byMood" },
  { href: "/search", label: "nav.smartSearch" },
  { href: `${routes.books()}?award=won`, label: "nav.prizeWinners" },
  { href: `${routes.books()}?priceMax=10`, label: "nav.underTen" },
] as const satisfies readonly { href: string; label: MessageKey }[];

/**
 * The Genres menu's data, on the server: the genre tree (counts included) and, for each
 * genre, up to two best-selling in-stock books with a cover for its preview. Cached like
 * every catalog read, so opening the menu or pointing at genres makes no request.
 */
async function GenreLinks() {
  const tree = await getGenreTree();
  const groups: MenuGroup[] = tree.map((parent) => ({
    slug: parent.slug,
    name: parent.name,
    genres: [...parent.children]
      .sort((x, y) => y.bookCount - x.bookCount)
      .map(({ slug, name, bookCount }) => ({ slug, name, bookCount })),
  }));
  const entries = await Promise.all(
    groups
      .flatMap((g) => g.genres)
      .map(async ({ slug }) => {
        const { items } = await getBooks({
          genre: slug,
          sort: "bestselling",
          inStock: true,
          limit: 8,
        }).catch(() => ({ items: [] as ProductSummary[] }));
        return [
          slug,
          items.filter((b) => b.coverId !== null || b.coverUrl !== null).slice(0, 2),
        ] as const;
      }),
  );
  return <GenresMenu groups={groups} previews={Object.fromEntries(entries)} />;
}

/** Staff collections showing today; nothing when there are none. */
export async function CollectionLinks({ withCovers = false }: { withCovers?: boolean }) {
  const { items } = await getCollections();
  if (items.length === 0) return null;
  if (withCovers) {
    return (
      <div className="grid content-start gap-1">
        <p className="px-3 pb-1 text-xs font-bold text-ink-muted uppercase">
          <T k="nav.collections" />
        </p>
        <ul className="grid gap-0.5">
          {items.slice(0, 4).map((c) => {
            const lead = c.books[0]?.book;
            return (
              <li key={c.slug}>
                <Link
                  href={routes.collection(c.slug)}
                  className={`${navItemClass} items-center justify-start gap-3 py-1.5`}
                >
                  {lead && (
                    <span aria-hidden className="w-8 shrink-0">
                      <BookCover
                        title={lead.title}
                        authorNames={lead.authorNames}
                        coverId={lead.coverId}
                        imageUrl={lead.coverUrl}
                        genreSlug={lead.genre.slug}
                        coverSize="M"
                        sizes="32px"
                      />
                    </span>
                  )}
                  <span className="grid min-w-0">
                    <span className="truncate font-semibold">{c.title}</span>
                    <span className="text-xs text-ink-muted tabular-nums">
                      {c.books.length === 1 ? (
                        <T k="books.count.one" />
                      ) : (
                        <T k="books.count.other" vars={{ count: c.books.length }} />
                      )}
                    </span>
                  </span>
                </Link>
              </li>
            );
          })}
        </ul>
      </div>
    );
  }
  return (
    <>
      <p className="mt-2 border-t border-line px-3 pt-3 pb-1 text-xs text-ink-muted">
        <T k="nav.collections" />
      </p>
      <ul className="grid gap-0.5">
        {items.map((c) => (
          <li key={c.slug}>
            <Link href={routes.collection(c.slug)} className={navItemClass}>
              {c.title}
            </Link>
          </li>
        ))}
      </ul>
    </>
  );
}

/**
 * ★ The mobile menu's genres (§3.3): the top-level genres only, one tap each (their pages
 * list the sub-genres), then the staff collections showing today. A failed lookup leaves
 * the menu's fixed links on their own rather than breaking the header.
 */
export async function MobileMenuSections() {
  const tree = await getGenreTree().catch(() => []);
  return (
    <>
      {tree.length > 0 && (
        <>
          <p className="mt-2 border-t border-line px-3 pt-3 pb-1 text-xs text-ink-muted">
            <T k="nav.genres" />
          </p>
          {/* Fiction and Non-fiction fold open to their genres and counts. */}
          <ul className="grid gap-0.5">
            {tree.map((parent) => (
              <li key={parent.slug}>
                <details className="group/fold">
                  <summary className="flex cursor-pointer list-none items-center justify-between px-3 py-2 font-editorial text-lg italic focus-visible:outline-2 focus-visible:outline-ink [&::-webkit-details-marker]:hidden">
                    <GenreName slug={parent.slug} name={parent.name} />
                    <Arrow
                      direction="down"
                      className="size-3.5 transition-[rotate] duration-(--motion-fast) group-open/fold:rotate-[270deg]"
                    />
                  </summary>
                  <ul className="grid gap-0.5 pb-1">
                    <li>
                      <Link href={routes.genre(parent.slug)} className={navItemClass}>
                        <span className="font-semibold">
                          <GenreName slug={parent.slug} name={parent.name} />
                        </span>
                      </Link>
                    </li>
                    {[...parent.children]
                      .sort((x, y) => y.bookCount - x.bookCount)
                      .map((genre) => (
                        <li key={genre.slug}>
                          <Link href={routes.genre(genre.slug)} className={navItemClass}>
                            <span>
                              <GenreName slug={genre.slug} name={genre.name} />
                            </span>
                            <span className="text-xs text-ink-muted tabular-nums">
                              {genre.bookCount}
                            </span>
                          </Link>
                        </li>
                      ))}
                  </ul>
                </details>
              </li>
            ))}
          </ul>
        </>
      )}
      <CollectionLinksSafe />
    </>
  );
}

async function CollectionLinksSafe({ withCovers = false }: { withCovers?: boolean }) {
  try {
    return await CollectionLinks({ withCovers });
  } catch {
    return null;
  }
}

/**
 * The header's shopping destinations: Books (the whole catalog, a direct link), Genres (a
 * menu of real catalog genres), Discover (new arrivals, moods, smart search, prizes,
 * budget and the staff collections). Menus open on click.
 */
export function ShopNav({ className }: { className?: string }) {
  return (
    <Landmark labelKey="nav.main" className={className}>
      <ul className="flex items-center gap-0.5">
        <li>
          <NavLink href={routes.books()}>
            <T k="nav.books" />
          </NavLink>
        </li>
        <li>
          {/* The editorial directory (GenresMenu): on warm paper with a hairline frame and
              a soft shadow instead of the hard offset one. */}
          <NavDisclosure
            label={<T k="nav.genres" />}
            buttonClassName={menuButton}
            panelClassName="w-[min(57rem,calc(100vw-22rem))] max-h-[80vh] overflow-y-auto border border-ink/80 bg-paper p-0 shadow-[0_18px_40px_-20px_rgb(0_0_0/0.35)]"
          >
            <Suspense
              fallback={
                <p className="px-5 py-4 text-sm text-ink-muted">
                  <T k="nav.genres.loading" />
                </p>
              }
            >
              <GenreLinks />
            </Suspense>
          </NavDisclosure>
        </li>
        <li>
          {/* An editorial mega menu: the ways in as large type on the left, today's staff
              collections (each with its lead cover) on the right. */}
          <NavDisclosure
            label={<T k="nav.discover" />}
            buttonClassName={menuButton}
            panelClassName="grid w-[40rem] max-w-[calc(100vw-2rem)] gap-4 p-3 sm:grid-cols-[1.15fr_1fr]"
          >
            <ul className="grid content-start">
              {DISCOVER_LINKS.map(({ href, label }, i) => (
                <li
                  key={label}
                  // Each opening, the links settle in one after another (25ms apart).
                  style={{ transitionDelay: `${60 + i * 25}ms` }}
                  className="border-b border-line transition-[opacity,translate] duration-(--motion-standard) ease-page last:border-0 starting:-translate-y-1 starting:opacity-0"
                >
                  <Link href={href} className={navFeatureClass}>
                    <T k={label} />
                    <Arrow className="size-4 -translate-x-1.5 opacity-0 transition-[opacity,translate] duration-(--motion-fast) ease-page group-hover/feature:translate-x-0 group-hover/feature:opacity-100 group-focus-visible/feature:translate-x-0 group-focus-visible/feature:opacity-100" />
                  </Link>
                </li>
              ))}
            </ul>
            <Suspense fallback={null}>
              <CollectionLinksSafe withCovers />
            </Suspense>
          </NavDisclosure>
        </li>
      </ul>
    </Landmark>
  );
}
