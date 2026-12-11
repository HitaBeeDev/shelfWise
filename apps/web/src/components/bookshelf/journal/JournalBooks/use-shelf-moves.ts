"use client";

import type { ShelfEntry, ShelfStatus } from "@shelfwise/shared";
import type { RefObject } from "react";

import { useToast } from "@/components/ui/toast/use-toast";
import { useT } from "@/i18n/client/use-t";
import type { ShelfFilter } from "@/lib/bookshelf/bookshelf.types";
import { leave } from "@/lib/use-flip/leave";

import { useBookshelf } from "../../use-bookshelf/use-bookshelf";

/**
 * Moving or removing a book animates it out of the list first. After a book moves shelf,
 * focus goes to its neighbour's shelf button so the keyboard keeps its place.
 */
export function useShelfMoves(listRef: RefObject<HTMLUListElement | null>, view: ShelfFilter) {
  const t = useT();
  const toast = useToast();
  const shelf = useBookshelf();
  const tileOf = (entry: ShelfEntry) =>
    listRef.current?.querySelector<HTMLElement>(`[data-flip="${CSS.escape(entry.id)}"]`);

  const move = async (entry: ShelfEntry, status: ShelfStatus | null) => {
    if (status === entry.status) return;
    const el = tileOf(entry);
    const leaves = view !== "ALL" && view !== status;
    const neighbour = (el?.nextElementSibling ?? el?.previousElementSibling) as HTMLElement | null;
    const out = leaves ? leave(el) : null;
    await out?.done;
    try {
      await shelf.status.mutateAsync({ id: entry.id, status });
      if (leaves) neighbour?.querySelector<HTMLElement>("[data-status-button]")?.focus();
      if (status === "READ") {
        toast({ title: t("journal.markedRead"), description: entry.title, variant: "success" });
      } else if (status === "READING") {
        toast({ title: t("journal.markedReading"), description: entry.title, variant: "success" });
      }
    } catch {
      out?.restore();
    }
  };

  const remove = async (entry: ShelfEntry) => {
    const out = leave(tileOf(entry));
    await out.done;
    shelf.remove.mutate(entry.id, { onError: out.restore });
  };

  return { move, remove };
}
