import { Suspense } from "react";

import { GenreName, Landmark, Link, T } from "@/i18n/client";
import type { MessageKey } from "@/i18n/messages";
import { routes } from "@/lib/routes";
import { getCollections, getGenreTree } from "@/lib/server-api";

import { navItemClass } from "./nav-styles";
import { NavDisclosure } from "./NavDisclosure";

/** A hairline grows under the hovered link: feedback without boxes. */
const topLinkClass =
  "relative flex h-11 items-center rounded-sm px-2 text-[0.9375rem] whitespace-nowrap lg:px-3 font-medium text-ink focus-visible:outline-2 focus-visible:outline-ring after:absolute after:inset-x-2 after:bottom-2 lg:after:inset-x-3 after:h-px after:origin-left after:scale-x-0 after:bg-ink after:transition-transform after:duration-150 after:ease-emphasis hover:after:scale-x-100";

/** Fixed ways in: each is a real catalog query or a homepage section. */
const DISCOVER_LINKS = [
  { href: `${routes.home()}#moods`, label: "nav.byMood" },
  { href: "/search", label: "nav.smartSearch" },
  { href: `${routes.books()}?award=won`, label: "nav.prizeWinners" },
  { href: `${routes.books()}?priceMax=10`, label: "nav.underTen" },
] as const satisfies readonly { href: string; label: MessageKey }[];

async function GenreLinks() {
  const tree = await getGenreTree();
  return (
    <div className="grid gap-4 sm:grid-cols-2">
      {tree.map((parent) => (
        <div key={parent.slug} className="grid content-start gap-0.5">
          <Link
            href={routes.genre(parent.slug)}
            className="rounded-sm px-3 pt-1 pb-1.5 font-serif text-base text-ink hover:underline focus-visible:outline-2 focus-visible:outline-ring"
          >
            <GenreName slug={parent.slug} name={parent.name} />
          </Link>
          <ul className="grid gap-0.5">
            {[...parent.children]
              .sort((x, y) => y.bookCount - x.bookCount)
              .map((genre) => (
                <li key={genre.slug}>
                  <Link href={routes.genre(genre.slug)} className={navItemClass}>
                    <span>
                      <GenreName slug={genre.slug} name={genre.name} />
                    </span>
                    <span className="text-xs text-ink-muted tabular-nums">{genre.bookCount}</span>
                  </Link>
                </li>
              ))}
          </ul>
        </div>
      ))}
    </div>
  );
}

/** Staff collections showing today; nothing when there are none. */
export async function CollectionLinks() {
  const { items } = await getCollections();
  if (items.length === 0) return null;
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
          <ul className="grid gap-0.5">
            {tree.map((parent) => (
              <li key={parent.slug}>
                <Link href={routes.genre(parent.slug)} className={navItemClass}>
                  <GenreName slug={parent.slug} name={parent.name} />
                </Link>
              </li>
            ))}
          </ul>
        </>
      )}
      <CollectionLinksSafe />
    </>
  );
}

async function CollectionLinksSafe() {
  try {
    return await CollectionLinks();
  } catch {
    return null;
  }
}

/**
 * The header's shopping destinations: Books (the whole catalog, a direct link), Genres (a
 * menu of real catalog genres), Discover (moods, smart search, prizes, budget and the
 * staff collections) and New arrivals (the catalog by date added). Menus open on click.
 */
export function ShopNav({ className }: { className?: string }) {
  return (
    <Landmark labelKey="nav.main" className={className}>
      <ul className="flex items-center gap-0.5">
        <li>
          <Link href={routes.books()} className={topLinkClass}>
            <T k="nav.books" />
          </Link>
        </li>
        <li>
          <NavDisclosure
            label={<T k="nav.genres" />}
            panelClassName="max-h-[70vh] w-[32rem] max-w-[calc(100vw-2rem)] overflow-y-auto"
          >
            <Suspense
              fallback={
                <p className="px-3 py-2 text-sm text-ink-muted">
                  <T k="nav.genres.loading" />
                </p>
              }
            >
              <GenreLinks />
            </Suspense>
            <Link
              href={routes.books()}
              className="mt-2 block border-t border-line px-3 pt-3 pb-1 text-sm font-medium text-accent hover:underline focus-visible:outline-2 focus-visible:outline-ring"
            >
              <T k="nav.allBooks" />
            </Link>
          </NavDisclosure>
        </li>
        <li>
          <NavDisclosure label={<T k="nav.discover" />} panelClassName="w-64">
            <ul className="grid gap-0.5">
              {DISCOVER_LINKS.map(({ href, label }) => (
                <li key={label}>
                  <Link href={href} className={navItemClass}>
                    <T k={label} />
                  </Link>
                </li>
              ))}
            </ul>
            <Suspense fallback={null}>
              <CollectionLinks />
            </Suspense>
          </NavDisclosure>
        </li>
        <li>
          <Link href={`${routes.books()}?sort=added`} className={topLinkClass}>
            <T k="nav.newArrivals" />
          </Link>
        </li>
      </ul>
    </Landmark>
  );
}
