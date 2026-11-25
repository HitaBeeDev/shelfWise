"use client";

import type { Language } from "@shelfwise/shared";
import { useSyncExternalStore } from "react";

import { STORAGE_KEYS } from "@/lib/storage-keys";

/**
 * The header's EN / DE switch. It picks the *book* language, not the interface language
 * (the UI is English, CHECKLIST 0.1): which example searches the hero offers, which books
 * open the home page, and the hero's placeholder. Search itself understands both either way.
 *
 * Kept in localStorage; the server and the first client render use English, so hydration
 * matches, and a German choice applies right after mount.
 */
export const DEFAULT_BOOK_LANGUAGE: Language = "en";

const listeners = new Set<() => void>();
/** The choice when storage is blocked. */
let memory: Language | null = null;

function read(): Language {
  try {
    return localStorage.getItem(STORAGE_KEYS.bookLanguage) === "de" ? "de" : "en";
  } catch {
    return DEFAULT_BOOK_LANGUAGE;
  }
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  // Another tab switched: follow it.
  const onStorage = (e: StorageEvent) => {
    if (e.key === STORAGE_KEYS.bookLanguage) listener();
  };
  window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", onStorage);
  };
}

export function setBookLanguage(language: Language) {
  try {
    localStorage.setItem(STORAGE_KEYS.bookLanguage, language);
  } catch {
    // Storage blocked: the choice lasts until the next page load.
    memory = language;
  }
  for (const listener of listeners) listener();
}

export function useBookLanguage(): Language {
  return useSyncExternalStore(
    subscribe,
    () => memory ?? read(),
    () => DEFAULT_BOOK_LANGUAGE,
  );
}
