"use client";

import { type RefObject, useEffect, useState } from "react";

import { draftListeners, drafts } from "./SearchBar.constants";
import { writeDraft } from "./write-draft";

export function useSyncedDraft(
  defaultValue: string,
  syncKey: string | undefined,
  inputRef: RefObject<HTMLInputElement | null>,
) {
  const [value, setLocalValue] = useState(defaultValue);
  const setValue = (text: string) => {
    setLocalValue(text);
    writeDraft(syncKey, text);
  };
  // A synced box follows the others' text, except while it's the one in use: typing is
  // never interrupted and focus never moves.
  useEffect(() => {
    if (!syncKey) return;
    const take = (key: string) => {
      if (key !== syncKey || inputRef.current === document.activeElement) return;
      setLocalValue(drafts.get(key) ?? "");
    };
    if (drafts.has(syncKey)) take(syncKey);
    draftListeners.add(take);
    return () => {
      draftListeners.delete(take);
    };
  }, [syncKey, inputRef]);
  return [value, setValue] as const;
}
