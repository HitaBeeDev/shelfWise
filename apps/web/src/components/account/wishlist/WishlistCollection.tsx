"use client";

import { WISHLISTS_MAX } from "@shelfwise/shared";
import { useEffect, useRef, useState } from "react";

import { useWishlist } from "@/components/shop/wishlist/use-wishlist";
import { ErrorState } from "@/components/ui/ErrorState";
import { Skeleton } from "@/components/ui/Skeleton";
import { useT } from "@/i18n/client";

import { reducedMotion, type Sort, type View } from "./collection";
import { CollectionTabs, PANEL_ID, tabId } from "./CollectionTabs";
import { CollectionTools } from "./CollectionTools";
import { EmptyCollection } from "./EmptyCollection";
import { ManageListDialog } from "./ManageListDialog";
import { NewListDialog } from "./NewListDialog";
import { SavedBooks } from "./SavedBooks";

/** How long the outgoing list fades before the chosen one comes in (wl-out). */
const OUT_MS = 120;

/**
 * ★ Account → Wishlist's collection (CHECKLIST 25.6): the reader's lists as tabs, the
 * chosen list's books (or the empty field), and list management in dialogs.
 *
 * Everything is the account's one wishlist query (useWishlist), the same cache the
 * overview's counts and every heart in the shop read, so a change anywhere shows here
 * without a reload, and a change here shows there. Sorting and grid / list stay as they
 * are while switching lists.
 *
 * Switching lists: the tab changes at once; the books on screen fade (120ms) and are
 * marked busy, then the chosen list rises in (260ms). The data is already in the cache,
 * so nothing waits on the network and no list is shown under another's name.
 */
export function WishlistCollection() {
  const wishlist = useWishlist();
  const t = useT();
  const [selected, setSelected] = useState<string | null>(null);
  const [outgoing, setOutgoing] = useState<string | null>(null);
  const [sort, setSort] = useState<Sort>("recent");
  const [view, setView] = useState<View>("grid");
  const [dialog, setDialog] = useState<"new" | "manage" | null>(null);
  // Counts openings of "Manage", so each one starts from the saved settings.
  const [manageRound, setManageRound] = useState(0);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);

  if (wishlist.query.isPending) return <CollectionSkeleton />;
  if (wishlist.query.isError) {
    return (
      <div className="pt-6">
        <ErrorState
          error={wishlist.query.error}
          title={t("wishView.error")}
          onRetry={() => void wishlist.query.refetch()}
        />
      </div>
    );
  }

  const lists = wishlist.lists;
  const current = lists.find((l) => l.id === selected) ?? lists[0] ?? null;
  const shown = (outgoing && lists.find((l) => l.id === outgoing)) || current;

  const select = (listId: string) => {
    if (listId === current?.id) return;
    setSelected(listId);
    clearTimeout(timer.current);
    if (!current || reducedMotion()) {
      setOutgoing(null);
      return;
    }
    setOutgoing((was) => was ?? current.id);
    timer.current = setTimeout(() => setOutgoing(null), OUT_MS);
  };

  const newList = (
    <NewListDialog
      open={dialog === "new"}
      onClose={() => setDialog(null)}
      onCreated={(listId) => {
        setDialog(null);
        select(listId);
      }}
    />
  );

  // No list yet (the API makes the main one with the first saved book): no made-up tab,
  // just the way to start one and the empty field.
  if (!current || !shown) {
    return (
      <div className="grid gap-5 pt-5 lg:pt-6">
        {lists.length < WISHLISTS_MAX && (
          <button
            type="button"
            onClick={() => setDialog("new")}
            className="h-11 justify-self-start text-sm font-medium text-ink underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink"
          >
            {t("wishView.new")}
          </button>
        )}
        <div data-wl-in="">
          <EmptyCollection isDefault />
        </div>
        {newList}
      </div>
    );
  }

  const empty = shown.items.length === 0;

  return (
    <>
      <CollectionTabs
        lists={lists}
        current={current}
        onSelect={select}
        onNew={() => setDialog("new")}
        onManage={() => {
          setManageRound((n) => n + 1);
          setDialog("manage");
        }}
        tools={
          empty ? undefined : (
            <CollectionTools
              list={shown}
              sort={sort}
              view={view}
              onSort={setSort}
              onView={setView}
            />
          )
        }
      />

      <div
        id={PANEL_ID}
        role="tabpanel"
        aria-labelledby={tabId(current.id)}
        aria-busy={outgoing ? true : undefined}
        className="pt-4 lg:pt-5"
      >
        <div
          // A new element for each list, and when a list turns empty or gets its first
          // book, so each arrival rises in; the leaving one fades first.
          key={`${shown.id}:${empty ? "empty" : "books"}`}
          data-wl-in={outgoing ? undefined : ""}
          data-wl-out={outgoing ? "" : undefined}
        >
          {empty ? (
            <EmptyCollection isDefault={shown.isDefault} />
          ) : (
            <SavedBooks list={shown} lists={lists} sort={sort} view={view} />
          )}
        </div>
      </div>

      <ManageListDialog
        key={`${current.id}:${manageRound}`}
        list={current}
        open={dialog === "manage"}
        onClose={() => setDialog(null)}
      />
      {newList}
    </>
  );
}

/** The collection's shape while the lists load: the one control row, then a few tiles. */
export function CollectionSkeleton() {
  return (
    <div aria-hidden className="grid gap-4 lg:gap-5">
      <div className="flex items-center justify-between gap-6 border-b border-line pt-3 pb-2.5 lg:pt-4">
        <div className="flex gap-2">
          <Skeleton className="h-10 w-36 rounded-none" />
          <Skeleton className="h-10 w-24 rounded-none" />
        </div>
        <Skeleton className="h-10 w-28 rounded-none" />
      </div>
      <div className="grid grid-cols-2 gap-x-4 gap-y-9 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
        {Array.from({ length: 5 }, (_, i) => (
          <div key={i} className="grid gap-3">
            <Skeleton className="aspect-[5/6] w-full rounded-none" />
            <Skeleton className="h-4 w-3/4 rounded-none" />
            <Skeleton className="h-3 w-1/2 rounded-none" />
          </div>
        ))}
      </div>
    </div>
  );
}
