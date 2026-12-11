"use client";

import { useId, useState } from "react";

import { cn } from "@/lib/utils";

import type { Mood } from "../home-data/load-moods";
import { ROOMS } from "./mood-room.constants";
import { MoodHeader } from "./MoodHeader";
import { MoodIndex } from "./MoodIndex";
import { MoodLeadCover } from "./MoodLeadCover";
import { MoodLeadText } from "./MoodLeadText";
import { MoodOthers } from "./MoodOthers";

/**
 * Moods change on click, tap or arrow keys, never hover. Every mood's books were fetched on
 * the server, so switching never waits or races.
 */
export function MoodRoom({ moods }: { moods: Mood[] }) {
  const id = useId();
  const [current, setCurrent] = useState(0);
  const [featured, setFeatured] = useState(0);
  const mood = moods[current] ?? moods[0]!;
  const room = ROOMS[mood.key];
  const books = mood.books;
  const lead = books[featured] ?? books[0]!;

  return (
    <section
      id="moods"
      aria-labelledby="moods-title"
      style={{ backgroundColor: room.bg }}
      className={cn(
        "transition-[background-color,color] duration-(--motion-layout) ease-page",
        room.dark ? "text-paper" : "text-ink",
      )}
    >
      <div className="mx-auto grid w-full max-w-shell gap-6 px-6 py-14 md:px-12 lg:gap-8 lg:py-16 xl:px-16">
        <MoodHeader />
        <div className="grid gap-10 lg:grid-cols-12 lg:gap-x-5">
          <MoodIndex
            idPrefix={id}
            moods={moods}
            current={current}
            onChoose={(i) => {
              setCurrent(i);
              setFeatured(0);
            }}
          />
          <div
            aria-live="polite"
            className="grid content-start gap-6 sm:grid-cols-[auto_minmax(0,1fr)] sm:gap-x-8 lg:col-span-7"
          >
            <div data-scroll="art" data-scroll-delay={260} className="justify-self-start">
              <MoodLeadCover key={`${mood.key}-${lead.id}`} book={lead} />
            </div>
            <div className="grid min-w-0 content-between gap-6">
              <MoodLeadText key={`${mood.key}-${lead.id}-text`} book={lead} />
              <MoodOthers
                mood={mood}
                others={books.filter((b) => b.id !== lead.id)}
                onFeature={(bookId) => setFeatured(books.findIndex((b) => b.id === bookId))}
              />
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
