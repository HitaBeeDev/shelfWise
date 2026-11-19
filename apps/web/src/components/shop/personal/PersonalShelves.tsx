"use client";

import { PERSONAL_SHELF_SIZE } from "@shelfwise/shared";
import { useQuery } from "@tanstack/react-query";
import { useState } from "react";

import { useUser } from "@/components/providers/AuthProvider";
import { BookGridSkeleton } from "@/components/shop/BookGrid";
import { Shelf } from "@/components/shop/Shelf";
import { Skeleton } from "@/components/ui/Skeleton";
import { endpoint } from "@/lib/api";
import { personalKeys } from "@/lib/query-keys";

import { PERSONAL_SHELF_COPY } from "./personal-labels";
import { ClearViewedButton, RememberViewingSwitch } from "./RememberViewingSwitch";
import { SuggestionCard } from "./SuggestionCard";
import { useDismissals } from "./use-dismissals";
import { useViewHistory } from "./use-view-history";

const GRID = "grid grid-cols-2 gap-x-3 gap-y-6 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5";

/**
 * ★ The homepage's personal shelves (CHECKLIST 25.2), client-side because the page
 * itself is static: next in your series, more by your authors, like what you looked
 * at, picked for you. Waits for the session and the browser's switch, so a signed-in
 * reader never gets the guest answer first. A failed load is quiet: the page is
 * complete without it. Below them, the opt-in "Remember books I look at" switch.
 */
export function PersonalShelves() {
  const history = useViewHistory();
  return (
    <>
      {history && <Shelves viewed={history.browserViewed} />}
      {history && !history.remembering && <OptIn />}
    </>
  );
}

/** One quiet line: what the switch does, before anything is stored. */
function OptIn() {
  const { user } = useUser();
  return (
    <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-3 border-y border-line py-4">
      <p className="text-sm text-ink-muted">
        {user
          ? "Want to see the books you opened, and more like them? We can remember them on your account, on every device."
          : "Want to see the books you opened, and more like them? We can remember them in this browser only."}
      </p>
      <RememberViewingSwitch />
    </div>
  );
}

function Shelves({ viewed }: { viewed: string[] }) {
  const { user, status } = useUser();
  const userId = user?.id ?? null;

  const { browserHidden } = useDismissals();
  // Read once: a book hidden now stays on screen as "Hidden · Undo" until the next visit.
  const [hidden] = useState(browserHidden);

  const query = useQuery({
    queryKey: personalKeys.shelves(userId, [...viewed, "|", ...hidden]),
    queryFn: ({ signal }) =>
      endpoint("personal.shelves", {
        query: { viewed: viewed.join(",") || undefined, hidden: hidden.join(",") || undefined },
        signal,
      }),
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
        {shelf.kind === "RECENTLY_VIEWED" && (
          <div className="flex flex-wrap items-center gap-x-6 gap-y-2">
            <RememberViewingSwitch />
            <ClearViewedButton />
          </div>
        )}
        <ul className={GRID}>
          {shelf.books.slice(0, PERSONAL_SHELF_SIZE).map((item) => (
            <li key={item.book.id}>
              <SuggestionCard item={item} dismissible={shelf.kind !== "RECENTLY_VIEWED"} />
            </li>
          ))}
        </ul>
      </Shelf>
    );
  });
}
