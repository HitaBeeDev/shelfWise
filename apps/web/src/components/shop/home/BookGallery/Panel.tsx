"use client";

import type { MouseEvent } from "react";

import { cn } from "@/lib/utils";

import { OPEN_GROW, WIDE } from "./BookGallery.constants";
import type { Entry, GalleryVariant } from "./BookGallery.types";
import { panelClasses } from "./panel-classes";
import { PanelCaption } from "./PanelCaption";
import { PanelCoverLink } from "./PanelCoverLink";
import { PanelDetails } from "./PanelDetails";
import { PanelIndexRow } from "./PanelIndexRow";
import { useFit } from "./use-fit";

interface PanelProps {
  pick: Entry;
  variant: GalleryVariant;
  i: number;
  on: boolean;
  onOpen: () => void;
  onCoverPress: () => void;
  onCoverClick: (e: MouseEvent) => void;
}

export function Panel({ pick: { book, note, tone }, variant, i, on, ...handlers }: PanelProps) {
  const { column, content } = useFit(on);
  const ranked = variant === "index";
  const style = {
    "--i": i,
    "--soft": tone.soft,
    "--deep": tone.deep,
    flexGrow: on ? OPEN_GROW[variant] : 1,
  };

  return (
    <li
      data-panel={variant}
      data-open={on || undefined}
      style={style}
      // Keyboard focus on the cover opens the panel; focus on a closed panel's own
      // controls (the Index's wishlist) leaves the selection alone.
      onFocus={(e) => {
        if ((e.target as HTMLElement).matches("[data-cover]")) handlers.onOpen();
      }}
      // The whole closed panel is a target; inside the open one, links and buttons act.
      onClick={() => {
        if (!on && window.matchMedia(WIDE).matches) handlers.onOpen();
      }}
      className={panelClasses(on)}
    >
      <span
        aria-hidden
        className={cn(
          "absolute inset-x-0 top-0 z-10 h-1 bg-vermilion transition-transform duration-[400ms] ease-page",
          on ? "origin-left scale-x-100" : "origin-right scale-x-0",
        )}
      />
      <PanelIndexRow position={i} genreName={book.genre.name} ranked={ranked} on={on} />
      {/* The body: one grid cell (caption and details stacked in it), a size container
          whose units size and centre everything inside, so the spare height is shared
          above and below instead of collecting on one side:
          --cap      room for the closed caption (two lines of title, two of author)
          --cover-h  closed: the tallest 2:3 cover the width allows over the caption
          --top      closed: where the cover + caption group starts, centred
          --open-w   open: the cover's width, up to 46% of the panel, less when the height
                     is what limits it (the details then get the difference)
          --open-h   open: that cover's height, centred */}
      <div
        data-variant={variant}
        className="[container-type:size] relative grid min-h-0 flex-1 grid-cols-[minmax(0,1fr)] grid-rows-[minmax(0,1fr)] [--cap:4.5rem] [--cover-h:min((100cqw_-_1.5rem)*1.5,100cqh_-_var(--cap)_-_1.5rem)] [--open-h:calc(var(--open-w)*1.5)] [--open-w:min(100cqw*0.46_-_1rem,(100cqh_-_1rem)/1.5)] [--top:max(0.25rem,(100cqh_-_var(--cover-h)_-_0.75rem_-_var(--cap))/2)] data-[variant=index]:[--cap:7.5rem]"
      >
        <PanelCoverLink
          book={book}
          position={i}
          ranked={ranked}
          on={on}
          onPress={handlers.onCoverPress}
          onClick={handlers.onCoverClick}
        />
        <PanelCaption book={book} ranked={ranked} on={on} />
        <PanelDetails
          book={book}
          note={note}
          ranked={ranked}
          on={on}
          columnRef={column}
          contentRef={content}
        />
      </div>
    </li>
  );
}
