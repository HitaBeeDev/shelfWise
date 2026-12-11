"use client";

import { coverImageUrl } from "@shelfwise/shared";
import { useState, ViewTransition } from "react";

import { BookCover } from "@/components/shop/BookCover/BookCover";
import { useT } from "@/i18n/client/use-t";

import { ZoomDialog } from "./cover-zoom/ZoomDialog";

interface CoverZoomProps {
  title: string;
  authorNames: string;
  coverId: number | null;
  coverUrl: string | null;
  genreSlug: string;
  morphName?: string;
}

/**
 * Only for a real image: the typographic fallback has nothing more to show.
 */
export function CoverZoom({
  title,
  authorNames,
  coverId,
  coverUrl,
  genreSlug,
  morphName,
}: CoverZoomProps) {
  const [open, setOpen] = useState(false);
  const large = coverImageUrl({ coverUrl, coverId }, "L");
  const t = useT();

  const art = (
    <BookCover
      title={title}
      authorNames={authorNames}
      coverId={coverId}
      imageUrl={coverUrl}
      genreSlug={genreSlug}
      sizes="(min-width: 768px) 40vw, 90vw"
      priority
      className="mx-auto max-w-sm"
    />
  );
  const cover = morphName ? (
    <ViewTransition name={morphName} share="morph" default="none">
      <div>{art}</div>
    </ViewTransition>
  ) : (
    art
  );
  if (!large) return cover;

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-label={t("cover.enlarge", { title })}
        aria-haspopup="dialog"
        className="group relative mx-auto block w-full max-w-sm cursor-zoom-in rounded-xs focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ring"
      >
        {cover}
        <span
          aria-hidden
          className="absolute right-2 bottom-2 grid size-8 place-items-center rounded-full bg-surface/90 text-ink opacity-0 shadow-sm transition-opacity group-hover:opacity-100 group-focus-visible:opacity-100 motion-reduce:transition-none"
        >
          <svg viewBox="0 0 16 16" className="size-4">
            <circle cx="7" cy="7" r="4.5" fill="none" stroke="currentColor" strokeWidth="1.5" />
            <path d="M10.5 10.5 14 14M7 5v4M5 7h4" stroke="currentColor" strokeWidth="1.5" />
          </svg>
        </span>
      </button>

      <ZoomDialog open={open} onClose={() => setOpen(false)} title={title} src={large} />
    </>
  );
}
