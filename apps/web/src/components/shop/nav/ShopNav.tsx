import Link from "next/link";
import { Suspense } from "react";

import { routes } from "@/lib/routes";
import { getCollections, getGenreTree } from "@/lib/server-api";

import { navItemClass } from "./nav-styles";
import { NavDisclosure } from "./NavDisclosure";

/** A hairline grows under the hovered link: feedback without boxes. */
const topLinkClass =
  "relative flex h-11 items-center rounded-sm px-3 text-[0.9375rem] font-medium text-ink focus-visible:outline-2 focus-visible:outline-ring after:absolute after:inset-x-3 after:bottom-2 after:h-px after:origin-left after:scale-x-0 after:bg-ink after:transition-transform after:duration-150 after:ease-emphasis hover:after:scale-x-100";

/** Fixed ways in: each is a real catalog query or a homepage section. */
const DISCOVER_LINKS = [
  { href: `${routes.home()}#moods`, label: "Browse by mood" },
  { href: "/search", label: "Smart search" },
  { href: `${routes.books()}?award=won`, label: "Prize winners" },
  { href: `${routes.books()}?priceMax=10`, label: "Under €10" },
] as const;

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
            {parent.name}
          </Link>
          <ul className="grid gap-0.5">
            {[...parent.children]
              .sort((x, y) => y.bookCount - x.bookCount)
              .map((genre) => (
                <li key={genre.slug}>
                  <Link href={routes.genre(genre.slug)} className={navItemClass}>
                    <span>{genre.name}</span>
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
async function CollectionLinks() {
  const { items } = await getCollections();
  if (items.length === 0) return null;
  return (
    <>
      <p className="mt-2 border-t border-line px-3 pt-3 pb-1 text-xs text-ink-muted">Collections</p>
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
 * The header's shopping destinations: Books (the whole catalog, a direct link), Genres (a
 * menu of real catalog genres), Discover (moods, smart search, prizes, budget and the
 * staff collections) and New arrivals (the catalog by date added). Menus open on click.
 */
export function ShopNav({ className }: { className?: string }) {
  return (
    <nav aria-label="Main" className={className}>
      <ul className="flex items-center gap-0.5">
        <li>
          <Link href={routes.books()} className={topLinkClass}>
            Books
          </Link>
        </li>
        <li>
          <NavDisclosure
            label="Genres"
            panelClassName="max-h-[70vh] w-[32rem] max-w-[calc(100vw-2rem)] overflow-y-auto"
          >
            <Suspense
              fallback={<p className="px-3 py-2 text-sm text-ink-muted">Loading genres…</p>}
            >
              <GenreLinks />
            </Suspense>
            <Link
              href={routes.books()}
              className="mt-2 block border-t border-line px-3 pt-3 pb-1 text-sm font-medium text-accent hover:underline focus-visible:outline-2 focus-visible:outline-ring"
            >
              All books
            </Link>
          </NavDisclosure>
        </li>
        <li>
          <NavDisclosure label="Discover" panelClassName="w-64">
            <ul className="grid gap-0.5">
              {DISCOVER_LINKS.map(({ href, label }) => (
                <li key={label}>
                  <Link href={href} className={navItemClass}>
                    {label}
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
            New arrivals
          </Link>
        </li>
      </ul>
    </nav>
  );
}
