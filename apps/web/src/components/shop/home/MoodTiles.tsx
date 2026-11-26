import type { Language } from "@shelfwise/shared";
import Link from "next/link";

import { BookCover } from "@/components/shop/BookCover";
import { routes } from "@/lib/routes";
import { getSearchShowcase } from "@/lib/server-api";
import { cn } from "@/lib/utils";

import { toShowcaseBook } from "./showcase";

/**
 * Discover by mood. Each card is a real search backed by a genre the parser knows (checked
 * against the catalog, so no card leads to unrelated books), and shows that search's own
 * top covers and count. With DE chosen, the same search asks for German books.
 */
const MOODS = [
  {
    label: "Dark & twisted",
    blurb: "Gothic mysteries, menace in every chapter",
    q: "a dark gothic mystery",
    tone: "bg-surface-sunken",
  },
  {
    label: "Slow & thoughtful",
    blurb: "Literary fiction that stays with you",
    q: "literary fiction",
    tone: "bg-accent-soft",
  },
  {
    label: "Historical worlds",
    blurb: "Other centuries, told as stories",
    q: "historical fiction",
    tone: "bg-apricot",
  },
  {
    label: "Impossible to put down",
    blurb: "Psychological thrillers, one more chapter",
    q: "psychological thriller",
    tone: "bg-success-soft",
  },
] as const;

async function MoodCard({ mood, language }: { mood: (typeof MOODS)[number]; language: Language }) {
  const query = language === "de" ? `${mood.q} in German` : mood.q;
  const result = await getSearchShowcase(query).catch(() => null);
  const covers = (result?.items ?? [])
    .filter((b) => b.coverId !== null || b.coverUrl !== null)
    .slice(0, 2)
    .map(toShowcaseBook);

  return (
    <Link
      href={routes.search(query)}
      className={cn(
        "group relative grid h-full min-h-72 content-start gap-2 overflow-hidden rounded-lg p-6",
        "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring",
        mood.tone,
      )}
    >
      <span className="font-serif text-2xl leading-tight text-ink sm:text-[1.75rem]">
        {mood.label}
      </span>
      <span className="max-w-[16rem] text-sm text-ink-muted">{mood.blurb}</span>
      <span className="mt-1 inline-flex items-center gap-1.5 text-sm font-medium text-accent">
        {result ? `${result.pageInfo.totalItems} books` : "Explore"}
        <span
          aria-hidden
          className="transition-transform duration-(--motion-hover) ease-emphasis group-hover:translate-x-1 group-focus-visible:translate-x-1"
        >
          →
        </span>
      </span>

      {/* Two of the search's own covers, fanned at the corner; they lift on hover. */}
      <span aria-hidden className="absolute right-5 -bottom-6 flex w-[58%] items-end">
        {covers.map((book, i) => (
          <span
            key={book.id}
            className={cn(
              "w-1/2 transition-transform duration-(--motion-hover) ease-emphasis",
              i === 0
                ? "z-10 translate-x-[18%] -rotate-6 group-hover:-translate-y-2 group-hover:-rotate-3"
                : "rotate-3 group-hover:-translate-y-3 group-hover:rotate-6",
            )}
          >
            <BookCover
              title={book.title}
              authorNames={book.authorNames}
              coverId={book.coverId}
              imageUrl={book.coverUrl}
              genreSlug={book.genreSlug}
              sizes="140px"
            />
          </span>
        ))}
      </span>
    </Link>
  );
}

export function MoodTiles({ language }: { language: Language }) {
  return (
    <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
      {MOODS.map((mood) => (
        <li key={mood.label}>
          <MoodCard mood={mood} language={language} />
        </li>
      ))}
    </ul>
  );
}
