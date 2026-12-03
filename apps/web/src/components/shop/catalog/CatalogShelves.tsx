"use client";

import { type CatalogShelf, catalogShelfSchema } from "@shelfwise/shared";
import { useSearchParams } from "next/navigation";
import { type MouseEvent, useLayoutEffect, useRef, useState } from "react";

import { Link, T } from "@/i18n/client";
import { withParams } from "@/lib/catalog-params";
import { routes } from "@/lib/routes";
import { cn } from "@/lib/utils";

import { useCatalogNavigation } from "./CatalogNavigation";

/** Discover first (no shelf), then each live shelf: one real Open Library query each. */
const SHELVES: (CatalogShelf | null)[] = [null, ...catalogShelfSchema.options];

const keyOf = (shelf: CatalogShelf | null) => shelf ?? "discover";

/**
 * ★ The live catalog's shelves on "All books" (docs/DECISIONS.md D11): Discover (a mix of
 * six genre shelves), new releases, the most read, modern fiction, non-fiction, classics.
 *
 * Square tabs in 14px medium type: the current one is a rich-black block with paper type,
 * the others transparent with a faint field on hover; no pills, no lime. The block slides
 * to the tab picked (240ms, the catalog's ease) the moment it's clicked, while the results
 * load through the catalog's shared transition (dimmed, never a skeleton); a later click
 * simply supersedes an earlier one. Before hydration, and with reduced motion, the current
 * tab carries its own block and nothing slides. Real links, so a shelf can be opened in a
 * new tab or shared; scrolls sideways on phones. Picking a shelf keeps the other filters
 * and the sort, and goes back to page 1.
 */
export function CatalogShelves() {
  const searchParams = useSearchParams();
  const { setParams } = useCatalogNavigation();
  const parsed = catalogShelfSchema.safeParse(searchParams.get("shelf"));
  const current = parsed.success ? parsed.data : null;
  // The tab picked shows at once; the URL catches up when the page has loaded.
  const [picked, setPicked] = useState<{ shelf: CatalogShelf | null; from: string } | null>(null);
  const active = picked && picked.from === searchParams.toString() ? picked.shelf : current;

  const list = useRef<HTMLUListElement>(null);
  const [block, setBlock] = useState<{ left: number; width: number } | null>(null);
  useLayoutEffect(() => {
    // The tab's list item: the link's own offsets are relative to it.
    const tab = list.current?.querySelector<HTMLElement>(
      `[data-shelf="${keyOf(active)}"]`,
    )?.parentElement;
    if (!tab) return;
    const place = () => setBlock({ left: tab.offsetLeft, width: tab.offsetWidth });
    place();
    // On phones the row scrolls: bring the tab into it, never the page.
    const row = list.current?.parentElement;
    if (
      row &&
      (tab.offsetLeft < row.scrollLeft ||
        tab.offsetLeft + tab.offsetWidth > row.scrollLeft + row.clientWidth)
    )
      row.scrollLeft = tab.offsetLeft - 16;
    // Fonts and the language switch change the tabs' widths.
    const observer = new ResizeObserver(place);
    observer.observe(tab);
    return () => observer.disconnect();
  }, [active]);

  const pick = (event: MouseEvent<HTMLAnchorElement>, shelf: CatalogShelf | null) => {
    // A new tab, a new window or a download: the browser's, as for any link.
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || event.button !== 0)
      return;
    event.preventDefault();
    if (shelf === active) return;
    setPicked({ shelf, from: searchParams.toString() });
    setParams({ shelf: shelf ?? undefined });
  };

  return (
    <nav
      aria-labelledby="catalog-shelves-label"
      data-catalog="tool"
      className="-mx-1 [scrollbar-width:none] overflow-x-auto"
    >
      <h2 id="catalog-shelves-label" className="sr-only">
        <T k="catalog.shelves.label" />
      </h2>
      <ul ref={list} className="relative flex min-w-max items-center px-1">
        {block && (
          <li
            aria-hidden
            className="pointer-events-none absolute top-0 left-0 h-9 bg-ink transition-[translate,width] duration-[240ms] ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none"
            style={{ translate: `${block.left}px 0`, width: block.width }}
          />
        )}
        {SHELVES.map((shelf) => {
          const on = shelf === active;
          return (
            <li key={keyOf(shelf)} className="relative">
              <Link
                href={withParams(routes.books(), searchParams, {
                  shelf: shelf ?? undefined,
                  page: undefined,
                })}
                data-shelf={keyOf(shelf)}
                onClick={(event) => pick(event, shelf)}
                aria-current={on ? "page" : undefined}
                className={cn(
                  "inline-flex h-9 items-center px-3.5 text-sm font-medium whitespace-nowrap",
                  "transition-[color,background-color] duration-[240ms] ease-[cubic-bezier(0.22,1,0.36,1)]",
                  "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink",
                  on
                    ? cn("text-paper", !block && "bg-ink")
                    : "text-ink/75 hover:bg-ink/[0.06] hover:text-ink",
                )}
              >
                <T k={`catalog.shelf.${keyOf(shelf)}`} />
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
