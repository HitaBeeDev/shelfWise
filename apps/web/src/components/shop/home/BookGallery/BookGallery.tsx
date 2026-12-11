"use client";

import { type MouseEvent, useRef, useState } from "react";

import { useT } from "@/i18n/client/use-t";
import { cn } from "@/lib/utils";

import { BOOK_GALLERY_CSS } from "./book-gallery-css";
import { WIDE } from "./BookGallery.constants";
import type { Entry, GalleryVariant } from "./BookGallery.types";
import { focusCoverByKey } from "./focus-cover-by-key";
import { Panel } from "./Panel";

/**
 * The closed caption and open details share one grid cell, so neither can reach into the
 * index row. Every change is CSS transitions, so a quick run of clicks redirects each
 * property instead of restarting. Panels open on click or focus, never on hover. A first
 * click on a closed panel's cover opens the panel, not the book.
 *
 * `variant="index"` is the Bestseller Index: the ranks never move, only the selection does.
 */
export function BookGallery({
  picks,
  variant = "edit",
  label,
}: {
  picks: Entry[];
  variant?: GalleryVariant;
  label?: string;
}) {
  const t = useT();
  const [active, setActive] = useState(0);
  // Which panel was open when the press began: pressing a cover focuses it, and focus
  // opens its panel before the click arrives, so the click alone can't tell.
  const openAtPress = useRef(0);

  /** A first click on a closed panel's cover opens the panel instead of leaving. */
  const openFirst = (e: MouseEvent, i: number) => {
    if (i === openAtPress.current || !window.matchMedia(WIDE).matches) return;
    // Enter on a focused cover (detail 0): focus already opened it, so follow the link.
    if (e.detail === 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.button !== 0) return;
    e.preventDefault();
    setActive(i);
  };

  return (
    <>
      <style href="book-gallery" precedence="default">
        {BOOK_GALLERY_CSS}
      </style>
      <ul
        aria-label={label ?? t("home.gallery.label")}
        onKeyDown={(e) => focusCoverByKey(e, active, picks.length)}
        className={cn(
          "-mx-6 flex snap-x snap-mandatory [scrollbar-width:none] gap-2 overflow-x-auto px-6 pb-1 md:-mx-12 md:px-12 [&::-webkit-scrollbar]:hidden",
          "lg:mx-0 lg:h-full lg:overflow-visible lg:px-0 lg:pb-0",
        )}
      >
        {picks.map((pick, i) => (
          <Panel
            key={pick.book.id}
            pick={pick}
            variant={variant}
            i={i}
            on={i === active}
            onOpen={() => setActive(i)}
            onCoverPress={() => {
              openAtPress.current = active;
            }}
            onCoverClick={(e) => openFirst(e, i)}
          />
        ))}
      </ul>
    </>
  );
}
