"use client";

import { routes } from "@/lib/routes";

import { Option, SearchBarProps } from "./SearchBar.types";

export function toEmptyOptions(
  recent: string[],
  popular: string[],
  examples: NonNullable<SearchBarProps["examples"]>,
): Option[] {
  const seen = new Set(recent.map((q) => q.toLowerCase()));
  // With examples to show, keep the list short: examples, then a few recent searches.
  if (examples.length > 0) {
    return [
      ...examples.map((e, i): Option => ({
        kind: "example",
        id: `example-${i}`,
        label: e.label,
        q: e.q,
        lang: e.lang,
        href: routes.search(e.q),
      })),
      ...recent.slice(0, 3).map((q, i): Option => ({
        kind: "recent",
        id: `recent-${i}`,
        label: q,
        href: routes.search(q),
      })),
    ];
  }
  return [
    ...recent.map((q, i): Option => ({
      kind: "recent",
      id: `recent-${i}`,
      label: q,
      href: routes.search(q),
    })),
    ...popular
      .filter((q) => !seen.has(q.toLowerCase()))
      .map((q, i): Option => ({
        kind: "popular",
        id: `popular-${i}`,
        label: q,
        href: routes.search(q),
      })),
  ];
}
