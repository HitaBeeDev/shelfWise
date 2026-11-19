"use client";

import { PERSONAL_SHELF_SIZE } from "@shelfwise/shared";
import { useQuery } from "@tanstack/react-query";

import { useUser } from "@/components/providers/AuthProvider";
import { BookCard } from "@/components/shop/BookCard";
import { BookGridSkeleton } from "@/components/shop/BookGrid";
import { Shelf } from "@/components/shop/Shelf";
import { Skeleton } from "@/components/ui/Skeleton";
import { endpoint } from "@/lib/api";
import { personalKeys } from "@/lib/query-keys";

import { PERSONAL_SHELF_COPY, reasonLabel } from "./personal-labels";
import { RememberViewingSwitch } from "./RememberViewingSwitch";
import { useRecentlyViewed } from "./use-recently-viewed";

const GRID = "grid grid-cols-2 gap-x-3 gap-y-6 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5";

/**
 * ★ The homepage's personal shelves (CHECKLIST 25.2), client-side because the page
 * itself is static: next in your series, more by your authors, like what you looked
 * at, picked for you. Waits for the session and the browser's switch, so a signed-in
 * reader never gets the guest answer first. A failed load is quiet: the page is
 * complete without it. Below them, the opt-in "Remember books I look at" switch.
 */
export function PersonalShelves() {
  const recent = useRecentlyViewed();
  return (
    <>
      {recent && <Shelves viewed={recent.viewed} />}
      {recent && !recent.remembering && <OptIn />}
    </>
  );
}

/** One quiet line: what the switch does, before anything is stored. */
function OptIn() {
  return (
    <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-3 border-y border-line py-4">
      <p className="text-sm text-ink-muted">
        Want a shelf of books like the ones you open? We can remember them in this browser only.
      </p>
      <RememberViewingSwitch />
    </div>
  );
}

function Shelves({ viewed }: { viewed: string[] }) {
  const { user, status } = useUser();
  const userId = user?.id ?? null;

  const query = useQuery({
    queryKey: personalKeys.shelves(userId, viewed),
    queryFn: ({ signal }) =>
      endpoint("personal.shelves", { query: { viewed: viewed.join(",") || undefined }, signal }),
    enabled: status !== "loading" && (userId !== null || viewed.length > 0),
    placeholderData: (previous) => previous,
  });

  if (query.isPending) {
    // Only when there's something to wait for: a guest without history gets no flash.
    return query.fetchStatus === "fetching" ? (
      <div className="grid gap-5">
        <Skeleton className="h-9 w-64" />
        <BookGridSkeleton count={5} />
      </div>
    ) : null;
  }
  if (query.isError) return null;

  return query.data.shelves.map((shelf) => {
    const copy = PERSONAL_SHELF_COPY[shelf.kind];
    return (
      <Shelf key={shelf.kind} eyebrow="For you" title={copy.title} description={copy.description}>
        {shelf.kind === "SIMILAR_TO_VIEWED" && (
          <RememberViewingSwitch className="justify-self-start" />
        )}
        <ul className={GRID}>
          {shelf.books.slice(0, PERSONAL_SHELF_SIZE).map(({ book, reason }) => (
            <li key={book.id}>
              <BookCard book={book}>
                <p className="text-xs text-ink-muted">{reasonLabel(reason)}</p>
              </BookCard>
            </li>
          ))}
        </ul>
      </Shelf>
    );
  });
}
