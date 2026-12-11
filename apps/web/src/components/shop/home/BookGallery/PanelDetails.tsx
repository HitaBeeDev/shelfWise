"use client";

import type { Ref } from "react";

import { cn } from "@/lib/utils";

import type { Entry } from "./BookGallery.types";
import { PanelBuy } from "./PanelBuy";
import { PanelSummary } from "./PanelSummary";

interface PanelDetailsProps {
  book: Entry["book"];
  note: Entry["note"];
  ranked: boolean;
  on: boolean;
  columnRef: Ref<HTMLDivElement>;
  contentRef: Ref<HTMLDivElement>;
}

/**
 * Beside the cover in the open panel (every panel on phones), centred on the cover's line.
 * Closed on wide screens: faded 8px to the left and invisible (out of the tab order),
 * never removed, so nothing jumps.
 */
export function PanelDetails({ book, note, ranked, on, columnRef, contentRef }: PanelDetailsProps) {
  return (
    <div
      ref={columnRef}
      className={cn(
        "col-start-1 row-start-1 my-2 mr-4 ml-[calc(var(--open-w)_+_2.25rem)] flex min-h-0 min-w-0 flex-col justify-center",
        "transition-[opacity,translate,visibility] ease-page",
        on
          ? "duration-0"
          : "lg:invisible lg:min-w-[13rem] lg:-translate-x-1.5 lg:opacity-0 lg:duration-(--motion-exit)",
      )}
    >
      {/* Groups 16px apart; inside a group, tighter (title to author 6px). */}
      <div ref={contentRef} className="grid shrink-0 gap-4">
        <PanelSummary book={book} note={note} ranked={ranked} />
        <PanelBuy book={book} />
      </div>
    </div>
  );
}
