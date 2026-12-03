"use client";

import { PERSONAL_SHELF_SIZE } from "@shelfwise/shared";
import { useQuery } from "@tanstack/react-query";
import { type ReactNode, useState } from "react";

import { useUser } from "@/components/providers/AuthProvider";
import { BookGridSkeleton } from "@/components/shop/BookGrid";
import { Shelf } from "@/components/shop/Shelf";
import { Skeleton } from "@/components/ui/Skeleton";
import { useT } from "@/i18n/client";
import { endpoint } from "@/lib/api";
import { bookGrid } from "@/lib/book-grid";
import { personalKeys } from "@/lib/query-keys";

import { PERSONAL_SHELF_COPY } from "./personal-labels";
import { PersonalizationSwitch } from "./PersonalizationSwitch";
import { ClearViewedButton, RememberViewingSwitch } from "./RememberViewingSwitch";
import { SuggestionCard } from "./SuggestionCard";
import { useDismissals } from "./use-dismissals";
import { usePersonalization } from "./use-personalization";
import { useViewHistory } from "./use-view-history";

const GRID = bookGrid();

/**
 * ★ The homepage's personal shelves (CHECKLIST 25.2), client-side because the page
 * itself is static: next in your series, more by your authors, like what you looked
 * at, picked for you. Waits for the session and the browser's switch, so a signed-in
 * reader never gets the guest answer first. A failed load is quiet: the page is
 * complete without it. Below them, one opt-in line at most: a signed-in reader who
 * hasn't consented to personalised suggestions is offered that first (without it the
 * other switch adds little); otherwise "Remember books I look at" while it's off.
 */
export function PersonalShelves() {
  const history = useViewHistory();
  const { user } = useUser();
  const personalization = usePersonalization();
  // Signed in: wait for the consent state, so the right line shows from the start.
  const ready = history !== null && (user === null || personalization !== null);
  return (
    <>
      {history && <Shelves viewed={history.browserViewed} consent={personalization?.enabled} />}
      {ready && personalization && !personalization.enabled ? (
        <ConsentOptIn />
      ) : (
        ready && !history.remembering && <OptIn />
      )}
    </>
  );
}

/** For signed-in readers who haven't consented: what turning it on means. */
function ConsentOptIn() {
  const t = useT();
  return (
    <OptInRow body={t("personal.consent")}>
      <PersonalizationSwitch />
    </OptInRow>
  );
}

/** One quiet line: what the switch does, before anything is stored. */
function OptIn() {
  const { user } = useUser();
  const t = useT();
  return (
    <OptInRow body={t(user ? "personal.optIn.account" : "personal.optIn.browser")}>
      <RememberViewingSwitch />
    </OptInRow>
  );
}

/**
 * The opt-in, set as a small editorial note: a heavy uppercase line, the plain-spoken
 * explanation (what is remembered and where; nothing is stored until it is switched on),
 * and the switch, on one hairline rule.
 */
function OptInRow({ body, children }: { body: string; children: ReactNode }) {
  const t = useT();
  return (
    <div className="flex flex-wrap items-center justify-between gap-x-8 gap-y-3 border-b border-ink/20 pb-5">
      <div className="grid max-w-2xl gap-1">
        <p className="text-xs font-black tracking-[0.02em] uppercase">
          {t("personal.optIn.title")}
        </p>
        <p className="text-sm text-pretty text-ink-muted">{body}</p>
      </div>
      {children}
    </div>
  );
}

function Shelves({ viewed, consent }: { viewed: string[]; consent: boolean | undefined }) {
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
