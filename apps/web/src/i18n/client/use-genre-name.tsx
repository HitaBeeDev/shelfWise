"use client";

import { useMemo } from "react";

import { hasMessage } from "../messages/has-message";
import { translate } from "../messages/translate";
import { useLang } from "./use-lang";

/**
 * A genre's name in the page's language: the dictionary's `genre.<slug>` when the shop
 * knows it, otherwise the name from the catalog.
 */
export function useGenreName() {
  const lang = useLang();
  return useMemo(
    () => (slug: string, fallback: string) => {
      const key = `genre.${slug}`;
      return hasMessage(key) ? translate(lang, key) : fallback;
    },
    [lang],
  );
}
