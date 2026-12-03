import type { ProductSummary } from "@shelfwise/shared";
import { Suspense } from "react";

import { GenreName, Landmark, Link, T } from "@/i18n/client";
import type { MessageKey } from "@/i18n/messages";
import { routes } from "@/lib/routes";
import { getBooks, getCollections, getGenreTree } from "@/lib/server-api";

import { BookCover } from "../BookCover";
import { Arrow } from "../home/Arrow";
import { GenresMenu, type MenuGroup } from "./GenresMenu";
import { navItemClass, navItemIndicator } from "./nav-styles";
import { NavDisclosure } from "./NavDisclosure";
import { NavLink } from "./NavLink";

/** The menus' buttons share the links' indicator instead of a grey box. */
const menuButton = `${navItemIndicator} gap-1 hover:bg-transparent aria-expanded:bg-transparent`;

/** Fixed ways in: each is a real catalog query or a homepage section, with one line on it. */
const DISCOVER_LINKS = [
  {
    href: `${routes.books()}?sort=added`,
    label: "nav.newArrivals",
    note: "nav.discover.newArrivals",
  },
  { href: `${routes.home()}#moods`, label: "nav.byMood", note: "nav.discover.byMood" },
  { href: "/search", label: "nav.smartSearch", note: "nav.discover.smartSearch" },
  {
    href: `${routes.books()}?award=won`,
    label: "nav.prizeWinners",
    note: "nav.discover.prizeWinners",
  },
  { href: `${routes.books()}?priceMax=10`, label: "nav.underTen", note: "nav.discover.underTen" },
] as const satisfies readonly { href: string; label: MessageKey; note: MessageKey }[];

/** The Discover menu's two headings: italic serif, quieter than the Genres menu's. */
const discoverHeading = "font-editorial text-[1.75rem] leading-none italic text-ink";

/** A Discover column settling in as the menu opens: 5px down into place, 40ms apart. */
const discoverColumn =
  "transition-[opacity,translate] duration-300 ease-page motion-reduce:transition-none starting:-translate-y-[5px] starting:opacity-0";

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
      <div
        style={{ transitionDelay: "40ms" }}
        className={`${discoverColumn} grid content-start gap-3 border-t border-ink/15 px-5 pt-4 pb-4 lg:border-t-0 lg:border-l`}
      >
        <p className={discoverHeading}>
          <T k="nav.discover.collections" />
        </p>
        <ul className="grid">
          {items.slice(0, 4).map((c) => {
            const lead = c.books[0]?.book;
            return (
              <li key={c.slug} className="border-b border-ink/15 last:border-0">
                <Link
                  href={routes.collection(c.slug)}
                  className="group/col flex items-center gap-3.5 px-1 py-2 text-ink focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ink"
                >
                  <span aria-hidden className="w-9 shrink-0">
                    {lead && (
                      <span className="block origin-bottom transition-[translate,scale] duration-200 ease-page group-hover/col:-translate-y-0.5 group-hover/col:scale-[1.035] group-focus-visible/col:-translate-y-0.5 group-focus-visible/col:scale-[1.035] motion-reduce:transition-none">
                        <BookCover
                          title={lead.title}
                          authorNames={lead.authorNames}
                          coverId={lead.coverId}
                          imageUrl={lead.coverUrl}
                          genreSlug={lead.genre.slug}
                          coverSize="M"
                          sizes="36px"
                        />
                      </span>
                    )}
                  </span>
                  <span className="grid min-w-0 flex-1 gap-0.5">
                    <span className="truncate text-[0.9375rem] leading-snug font-medium underline decoration-transparent decoration-1 underline-offset-[3px] transition-[text-decoration-color] duration-200 ease-page group-hover/col:decoration-current group-focus-visible/col:decoration-current">
                      {c.title}
                    </span>
                    <span className="text-xs text-ink-muted tabular-nums">
                      {c.books.length === 1 ? (
                        <T k="books.count.one" />
                      ) : (
                        <T k="books.count.other" vars={{ count: c.books.length }} />
                      )}
                    </span>
                  </span>
                  <Arrow className="size-3.5 text-ink/70 transition-[translate,color] duration-200 ease-page group-hover/col:translate-x-[3px] group-hover/col:text-ink group-focus-visible/col:translate-x-[3px] motion-reduce:transition-none" />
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
          {/* A small magazine index: the ways in, each with a line on where it goes, beside
              today's staff collections with their lead covers; a dark foot to everything.
              Warm paper, a 1px ink frame and a soft shadow, as the Genres menu. */}
          <NavDisclosure
            label={<T k="nav.discover" />}
            buttonClassName={menuButton}
            drop="short"
            keepInView
            panelClassName="w-[min(22rem,calc(100vw-2rem))] lg:w-[min(42rem,calc(100vw-2rem))] max-h-[80vh] overflow-y-auto border border-ink bg-paper p-0 shadow-[0_18px_40px_-20px_rgb(0_0_0/0.35)]"
          >
            <p className="mx-5 border-b border-ink pt-4 pb-2.5 text-[0.6875rem] font-medium tracking-[0.14em] text-ink-muted uppercase">
              <T k="nav.discover.kicker" />
            </p>
            <div className="grid lg:grid-cols-[minmax(0,48fr)_minmax(0,52fr)]">
              <div className={`${discoverColumn} grid content-start gap-3 px-5 pt-4 pb-4`}>
                <p className={discoverHeading}>
                  <T k="nav.discover.explore" />
                </p>
                <ul className="grid">
                  {DISCOVER_LINKS.map(({ href, label, note }, i) => (
                    <li key={label} className="border-b border-ink/15 last:border-0">
                      <Link
                        href={href}
                        className="group/way grid grid-cols-[1.5rem_minmax(0,1fr)_auto] items-center gap-x-2 px-1.5 py-2 text-ink transition-colors duration-[170ms] ease-page hover:bg-ink/[0.05] focus-visible:bg-ink/[0.05] focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ink motion-reduce:transition-none"
                      >
                        <span
                          aria-hidden
                          className="self-start pt-[0.2rem] text-[0.6875rem] font-medium text-vermilion-deep tabular-nums"
                        >
                          {String(i + 1).padStart(2, "0")}
                        </span>
                        <span className="grid min-w-0 transition-[translate] duration-[170ms] ease-page group-hover/way:translate-x-0.5 group-focus-visible/way:translate-x-0.5 motion-reduce:transition-none">
                          <span className="text-[0.9375rem] leading-snug font-medium">
                            <T k={label} />
                          </span>
                          <span className="truncate text-xs leading-snug text-ink-muted">
                            <T k={note} />
                          </span>
                        </span>
                        <Arrow className="size-3.5 text-ink/70 transition-[translate,color] duration-[170ms] ease-page group-hover/way:translate-x-1 group-hover/way:text-ink group-focus-visible/way:translate-x-1 motion-reduce:transition-none" />
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
              <Suspense fallback={null}>
                <CollectionLinksSafe withCovers />
              </Suspense>
            </div>
            <div className="flex items-center justify-between gap-4 bg-[#171714] px-5 py-2.5">
              <p
                aria-hidden
                className="text-[0.6875rem] font-medium tracking-[0.14em] text-lime uppercase"
              >
                <T k="nav.discover.curious" />
              </p>
              <Link
                href={routes.books()}
                className="group/all inline-flex items-center gap-2 text-[0.8125rem] font-medium text-[#f3f0e7] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-lime"
              >
                <T k="home.edit.all" />
                <Arrow className="size-3.5 transition-[translate] duration-200 ease-page group-hover/all:translate-x-1 motion-reduce:transition-none" />
              </Link>
            </div>
          </NavDisclosure>
        </li>
      </ul>
    </Landmark>
  );
}
