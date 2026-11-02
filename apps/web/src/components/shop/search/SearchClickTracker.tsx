"use client";

import { contract, type SearchClickInput } from "@shelfwise/shared";
import type { MouseEvent, ReactNode } from "react";

import { buildUrl } from "@/lib/api";

/**
 * Reports which result was opened (`POST /search/clicks` → SearchLog), so click-through
 * can be measured. One listener for the whole list: results mark themselves with
 * `data-result-slug` / `data-result-position`. `keepalive` lets the request finish while
 * the browser navigates to the book. Fire-and-forget: tracking never blocks a click.
 */
export function SearchClickTracker({
  searchId,
  children,
}: {
  searchId: string;
  children: ReactNode;
}) {
  const onClickCapture = (event: MouseEvent<HTMLDivElement>) => {
    const target = event.target as HTMLElement;
    if (!target.closest("a")) return;
    const result = target.closest<HTMLElement>("[data-result-slug]");
    const slug = result?.dataset.resultSlug;
    const position = Number(result?.dataset.resultPosition);
    if (!slug || !Number.isInteger(position)) return;

    const body: SearchClickInput = { searchId, productSlug: slug, position };
    void fetch(buildUrl(contract["search.click"].path), {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
      credentials: "include",
      keepalive: true,
    }).catch(() => undefined);
  };

  return <div onClickCapture={onClickCapture}>{children}</div>;
}
