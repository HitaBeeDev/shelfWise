"use client";

import { PERSONAL_SHELF_SIZE } from "@shelfwise/shared";
import { useQuery } from "@tanstack/react-query";
import { useState } from "react";

import { useUser } from "@/components/providers/auth/use-user";
import { BookGridSkeleton } from "@/components/shop/BookGrid/BookGridSkeleton";
import { Shelf } from "@/components/shop/Shelf/Shelf";
import { Skeleton } from "@/components/ui/Skeleton";
import { useT } from "@/i18n/client/use-t";
import { endpoint } from "@/lib/api/endpoint";
import { bookGrid } from "@/lib/book-grid";
import { personalKeys } from "@/lib/query-keys/account-keys";

import { PERSONAL_SHELF_COPY } from "../personal-labels";
import { ClearViewedButton } from "../RememberViewingSwitch/ClearViewedButton";
import { RememberViewingSwitch } from "../RememberViewingSwitch/RememberViewingSwitch";
import { SuggestionCard } from "../SuggestionCard";
import { useDismissals } from "../use-dismissals";

export const GRID = bookGrid();

export function Shelves({ viewed, consent }: { viewed: string[]; consent: boolean | undefined }) {
  const { user, status } = useUser();
  const t = useT();
  const userId = user?.id ?? null;

  const { browserHidden } = useDismissals();
  // Read once: a book hidden now stays on screen as "Hidden · Undo" until the next visit.
  const [hidden] = useState(browserHidden);

  const query = useQuery({
    queryKey: personalKeys.shelves(userId, [...viewed, "|", ...hidden, "|", String(consent)]),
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
      <Shelf
        key={shelf.kind}
        eyebrow={t("personal.eyebrow")}
        title={t(copy.title)}
        description={t(copy.description)}
      >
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
