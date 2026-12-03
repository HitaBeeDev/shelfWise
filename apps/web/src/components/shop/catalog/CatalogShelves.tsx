import { type CatalogShelf, catalogShelfSchema } from "@shelfwise/shared";

import { Link, T } from "@/i18n/client";
import { type CatalogSearchParams, withParams } from "@/lib/catalog-params";
import { routes } from "@/lib/routes";
import { cn } from "@/lib/utils";

/** Discover first (no shelf), then each live shelf: one real Open Library query each. */
const SHELVES: (CatalogShelf | null)[] = [null, ...catalogShelfSchema.options];

/**
 * ★ The live catalog's shelves on "All books" (docs/DECISIONS.md D11): Discover (a mix of
 * six genre shelves), new releases, the most read, modern fiction, non-fiction, classics.
 * A compact row of type in the sidebar's voice: the current one in rich black with a thin
 * vermilion rule under it, no pills, no fills. Scrolls sideways on phones. Picking a shelf
 * keeps the other filters and the sort, and goes back to page 1.
 */
export function CatalogShelves({ searchParams }: { searchParams: CatalogSearchParams }) {
  const raw = Array.isArray(searchParams.shelf) ? searchParams.shelf[0] : searchParams.shelf;
  const parsed = catalogShelfSchema.safeParse(raw);
  const current = parsed.success ? parsed.data : null;
  return (
    <nav
      aria-labelledby="catalog-shelves-label"
      data-catalog="tool"
      className="-mx-1 [scrollbar-width:none] overflow-x-auto"
    >
      <h2 id="catalog-shelves-label" className="sr-only">
        <T k="catalog.shelves.label" />
      </h2>
      <ul className="flex min-w-max items-end gap-x-5 px-1">
        {SHELVES.map((shelf) => {
          const active = shelf === current;
          return (
            <li key={shelf ?? "discover"}>
              <Link
                href={withParams(routes.books(), searchParams, {
                  shelf: shelf ?? undefined,
                  page: undefined,
                })}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "relative inline-flex h-8 items-center text-[0.8125rem] whitespace-nowrap text-ink-muted",
                  "transition-colors duration-(--motion-fast) ease-page hover:text-ink",
                  "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink",
                  "after:absolute after:inset-x-0 after:bottom-0 after:h-0.5 after:bg-vermilion after:opacity-0",
                  "aria-[current=page]:font-semibold aria-[current=page]:text-ink aria-[current=page]:after:opacity-100",
                )}
              >
                <T k={`catalog.shelf.${shelf ?? "discover"}`} />
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
