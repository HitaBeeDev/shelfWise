"use client";

import { useT } from "@/i18n/client/use-t";

import { useBookshelf } from "../../use-bookshelf/use-bookshelf";

/** Saves (or with null removes) the year's goal, then reports the confirmation to show. */
export function useGoalSave(year: number, onDone: (confirmation: string | null) => void) {
  const t = useT();
  const shelf = useBookshelf();
  const save = async (target: number | null) => {
    try {
      await shelf.goal.mutateAsync({ year, target });
      onDone(t(target === null ? "challenge.removed" : "challenge.saved"));
    } catch {
      // The toast says why; the editor stays open with what was typed.
    }
  };
  return { save, busy: shelf.goal.isPending };
}
