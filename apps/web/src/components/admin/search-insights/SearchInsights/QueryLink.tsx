"use client";

import Link from "next/link";

import { routes } from "@/lib/routes";

export function QueryLink({ query }: { query: string }) {
  return (
    <Link
      href={routes.search(query)}
      target="_blank"
      className="text-ink underline-offset-4 hover:underline"
      title="See these results in the shop (new tab)"
    >
      {query}
      <span className="sr-only"> (opens the shop search in a new tab)</span>
    </Link>
  );
}
