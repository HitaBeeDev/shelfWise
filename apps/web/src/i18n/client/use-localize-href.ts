"use client";

import { useMemo } from "react";

import { localizeHref } from "../config/localize-href";
import { useLang } from "./use-lang";

/** Turns a path into this language's path: "/books" → "/de/books" on German pages. */
export function useLocalizeHref() {
  const lang = useLang();
  return useMemo(() => (href: string) => localizeHref(href, lang), [lang]);
}
