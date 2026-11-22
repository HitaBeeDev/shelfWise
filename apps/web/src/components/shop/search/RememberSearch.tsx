"use client";

import { useEffect } from "react";

import { rememberSearch } from "@/lib/recent-searches";

/**
 * Adds the results page's query to this browser's recent searches. On the page, not the
 * box: a search reached by a link (an example prompt, a popular search) counts too.
 */
export function RememberSearch({ q }: { q: string }) {
  useEffect(() => {
    if (q) rememberSearch(q);
  }, [q]);
  return null;
}
