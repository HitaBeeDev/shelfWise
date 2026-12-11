"use client";

import { useMemo } from "react";

import { formatters } from "../format/formatters";
import { useLang } from "./use-lang";

/** Dates in the page's language: `format.date(iso)`, `format.dateTime(iso)`, … */
export function useFormat() {
  const lang = useLang();
  return useMemo(() => formatters(lang), [lang]);
}
