"use client";

import { WISHLISTS_MAX } from "@shelfwise/shared";

import { useT } from "@/i18n/client/use-t";

import { EmptyCollection } from "../EmptyCollection";

/** The API makes the main list with the first saved book, so no tab is invented. */
export function NoListsYet({ listCount, onNew }: { listCount: number; onNew: () => void }) {
  const t = useT();
  return (
    <>
      {listCount < WISHLISTS_MAX && (
        <button
          type="button"
          onClick={onNew}
          className="h-11 justify-self-start text-sm font-medium text-ink underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink"
        >
          {t("wishView.new")}
        </button>
      )}
      <div data-wl-in="">
        <EmptyCollection isDefault />
      </div>
    </>
  );
}
