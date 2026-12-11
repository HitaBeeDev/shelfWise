"use client";

import { useEffect } from "react";

import { rememberSearch } from "@/lib/recent-searches/remember-search";

/**
 * On the page rather than the box, so a search reached by a link counts too.
 */
export function RememberSearch({ q }: { q: string }) {
  useEffect(() => {
    if (q) rememberSearch(q);
  }, [q]);
  return null;
}
