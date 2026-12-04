"use client";

import { coverImageUrl } from "@shelfwise/shared";
import Image from "next/image";
import { useId, useState, ViewTransition } from "react";

import { BookCover } from "@/components/shop/BookCover";
import { useT } from "@/i18n/client";
import { coverSrc } from "@/lib/cover-src";
import { useNativeDialog } from "@/lib/use-native-dialog";
import { cn } from "@/lib/utils";

interface CoverZoomProps {
  title: string;
  authorNames: string;
  coverId: number | null;
  coverUrl: string | null;
  genreSlug: string;
  /** Shared with the same book's cover elsewhere (the home gallery): it morphs into place. */
  morphName?: string;
}

/**
 * ★ Cover zoom (CHECKLIST 25.1): the book page's cover opens full size in a native
 * <dialog> (focus trapped, Escape and a click outside close it, focus goes back to the
 * cover). Only for a real image: the typographic fallback has nothing more to show.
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
  const dialog = useNativeDialog(open, () => setOpen(false));
  const titleId = useId();
  const large = coverSrc(coverImageUrl({ coverUrl, coverId }, "L"));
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

      <dialog
        {...dialog}
        aria-labelledby={titleId}
        className={cn(
          "m-auto max-h-none max-w-none bg-transparent p-0",
          "opacity-0 open:opacity-100 starting:open:opacity-0",
          "transition-[opacity,display,overlay] transition-discrete duration-200 ease-page",
          "backdrop:bg-ink/80 backdrop:opacity-0 open:backdrop:opacity-100 starting:open:backdrop:opacity-0",
          "backdrop:transition-[opacity,display,overlay] backdrop:transition-discrete backdrop:duration-200",
          "motion-reduce:transition-none",
        )}
      >
        <h2 id={titleId} className="sr-only">
          {t("common.coverOf", { title })}
        </h2>
        {open && (
          <div className="relative aspect-[2/3] h-[min(85vh,calc((100vw-2rem)*1.5))] max-h-[85vh]">
            <Image
              src={large}
              alt={t("common.coverOf", { title })}
              fill
              sizes="(min-width: 640px) 57vh, 100vw"
              className="rounded-xs object-contain shadow-lg"
            />
          </div>
        )}
        <button
          type="button"
          onClick={() => setOpen(false)}
          aria-label={t("common.close")}
          autoFocus
          className="absolute top-2 right-2 grid size-9 place-items-center rounded-full bg-surface/90 text-ink shadow-sm hover:bg-surface focus-visible:outline-2 focus-visible:outline-ring"
        >
          <svg aria-hidden viewBox="0 0 16 16" className="size-4">
            <path d="M4 4l8 8M12 4l-8 8" stroke="currentColor" strokeWidth="1.5" />
          </svg>
        </button>
      </dialog>
    </>
  );
}
