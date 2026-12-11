"use client";

import { type CatalogShelf, catalogShelfSchema } from "@shelfwise/shared";
import { useSearchParams } from "next/navigation";
import { type MouseEvent, useRef, useState } from "react";

import { Link } from "@/i18n/client/Link";
import { T } from "@/i18n/client/T";
import { withParams } from "@/lib/catalog-params/with-params";
import { routes } from "@/lib/routes";
import { cn } from "@/lib/utils";

import { useCatalogNavigation } from "../CatalogNavigation/use-catalog-navigation";
import { keyOf } from "./key-of";
import { useShelfBlock } from "./use-shelf-block";

/** Discover first (no shelf), then each live shelf: one real Open Library query each. */
const SHELVES: (CatalogShelf | null)[] = [null, ...catalogShelfSchema.options];

/**
 * See docs/DECISIONS.md D11. Real links, so a shelf can be opened in a new tab or shared.
 * The block moves the moment a tab is clicked, before the URL catches up.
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
  const block = useShelfBlock(list, active);

  const pick = (event: MouseEvent<HTMLAnchorElement>, shelf: CatalogShelf | null) => {
    // Leave modified clicks to the browser.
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
