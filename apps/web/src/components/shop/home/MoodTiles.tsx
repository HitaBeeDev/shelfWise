"use client";

import Link from "next/link";

import { useBookLanguage } from "@/lib/book-language";
import { routes } from "@/lib/routes";
import { cn } from "@/lib/utils";

/**
 * Browse by mood: each tile is a plain smart search, and says so (the query is on the
 * tile), so a reader sees what the search box can do without typing. With DE chosen in
 * the header the same search asks for German books, the way a reader would type it.
 */
const MOODS = [
  {
    label: "Thought-provoking",
    blurb: "Big ideas that stay with you",
    q: "a thought-provoking novel about big ideas",
    tone: "bg-surface-sunken",
  },
  {
    label: "Cozy & comforting",
    blurb: "Warm, gentle, feel-good",
    q: "a cozy comforting feel-good story",
    tone: "bg-warning-soft",
  },
  {
    label: "Dark mysteries",
    blurb: "Gripping, tense, a little sinister",
    q: "a dark gripping mystery",
    tone: "bg-accent-soft",
  },
  {
    label: "Short reads",
    blurb: "Finished in a weekend",
    q: "a short book under 200 pages",
    tone: "bg-success-soft",
  },
] as const;

export function MoodTiles() {
  const language = useBookLanguage();
  return (
    <ul className="grid grid-cols-2 gap-3 lg:grid-cols-4">
      {MOODS.map(({ label, blurb, q, tone }) => {
        const query = language === "de" ? `${q} in German` : q;
        return (
          <li key={label}>
            <Link
              href={routes.search(query)}
              className={cn(
                "group grid h-full gap-1 rounded-md border border-line/60 p-4 sm:p-5",
                "transition-transform duration-200 ease-page hover:-translate-y-0.5 motion-reduce:transition-none",
                "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring",
                tone,
              )}
            >
              <span className="font-serif text-lg leading-tight text-ink sm:text-xl">{label}</span>
              <span className="text-sm text-ink-muted">{blurb}</span>
              <span className="mt-3 text-xs text-pretty text-ink-muted group-hover:text-accent">
                Searches “<span lang="en">{query}</span>”
              </span>
            </Link>
          </li>
        );
      })}
    </ul>
  );
}
