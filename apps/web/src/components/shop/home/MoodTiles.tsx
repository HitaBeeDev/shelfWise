"use client";

import Link from "next/link";

import { useBookLanguage } from "@/lib/book-language";
import { routes } from "@/lib/routes";
import { cn } from "@/lib/utils";

/**
 * Discover by feeling: each tile is a plain smart search, and says so (the query is on the
 * tile), so a reader sees what the search box can do without typing. With DE chosen in
 * the header the same search asks for German books, the way a reader would type it.
 */
const MOODS = [
  {
    label: "Dark & unsettling",
    blurb: "Tense, strange, a little sinister",
    q: "a dark unsettling psychological story",
    tone: "bg-cover-1",
  },
  {
    label: "Quiet & reflective",
    blurb: "Slow, thoughtful, stays with you",
    q: "a quiet reflective novel",
    tone: "bg-cover-2",
  },
  {
    label: "Impossible to put down",
    blurb: "One more chapter, then another",
    q: "a gripping page-turner thriller",
    tone: "bg-cover-3",
  },
  {
    label: "History through fiction",
    blurb: "Other centuries, told as stories",
    q: "historical fiction",
    tone: "bg-cover-5",
  },
] as const;

/**
 * Bookcloth-coloured tiles, like a row of spines: each a search, numbered like a catalog
 * index. Hover and keyboard focus lift the tile and slide its arrow, the same motion
 * tokens as every card in the shop.
 */
export function MoodTiles() {
  const language = useBookLanguage();
  return (
    <ul className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
      {MOODS.map(({ label, blurb, q, tone }, i) => {
        const query = language === "de" ? `${q} in German` : q;
        return (
          <li key={label}>
            <Link
              href={routes.search(query)}
              className={cn(
                "group relative grid h-full min-h-56 content-between gap-8 overflow-hidden rounded-md p-5 text-cover-text shadow-book sm:p-6",
                "transition-[translate,box-shadow] duration-(--motion-hover) ease-emphasis hover:-translate-y-1 hover:shadow-lg focus-visible:-translate-y-1",
                "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring",
                tone,
              )}
            >
              {/* A spine's raised bands. */}
              <span aria-hidden className="absolute inset-x-0 top-4 h-px bg-cover-text/20" />
              <span aria-hidden className="absolute inset-x-0 top-5 h-px bg-cover-text/20" />
              <span className="pt-4 font-mono text-xs tracking-widest text-cover-text/70">
                {String(i + 1).padStart(2, "0")}
              </span>
              <span className="grid gap-2">
                <span className="font-serif text-2xl leading-tight text-balance">{label}</span>
                <span className="text-sm text-cover-text/80">{blurb}</span>
                <span className="mt-2 flex items-center justify-between gap-3 border-t border-cover-text/20 pt-3 text-xs text-cover-text/80">
                  <span className="min-w-0 truncate">
                    “<span lang="en">{query}</span>”
                  </span>
                  <span
                    aria-hidden
                    className="transition-transform duration-(--motion-hover) ease-emphasis group-hover:translate-x-1 group-focus-visible:translate-x-1"
                  >
                    →
                  </span>
                </span>
              </span>
            </Link>
          </li>
        );
      })}
    </ul>
  );
}
