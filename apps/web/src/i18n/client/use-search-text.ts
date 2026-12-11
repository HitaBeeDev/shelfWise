"use client";

import { useMemo } from "react";

import { localizeSearchText } from "../search-text/localize-search-text";
import { useLang } from "./use-lang";

export function useSearchText() {
  const lang = useLang();
  return useMemo(() => (text: string) => localizeSearchText(lang, text), [lang]);
}
