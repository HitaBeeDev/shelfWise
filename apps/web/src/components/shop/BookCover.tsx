"use client";

import Image from "next/image";
import { useState } from "react";

import { cn } from "@/lib/utils";

/** Full class names (not built strings), so Tailwind sees them at build time. */
const COVER_COLOURS = [
  "bg-cover-1",
  "bg-cover-2",
  "bg-cover-3",
  "bg-cover-4",
  "bg-cover-5",
  "bg-cover-6",
  "bg-cover-7",
  "bg-cover-8",
] as const;

/** Same genre → same colour, so a shelf of fallback covers still reads as organised. */
export function coverColour(key: string): (typeof COVER_COLOURS)[number] {
  let hash = 0;
  for (const char of key) hash = (hash * 31 + char.charCodeAt(0)) >>> 0;
  return COVER_COLOURS[hash % COVER_COLOURS.length] ?? COVER_COLOURS[0];
}

interface BookCoverProps {
  title: string;
  authorNames: string;
  /** Open Library cover id (requested by id, never by ISBN). */
  coverId?: number | null;
  /** A custom cover uploaded in the admin (Cloudinary). Wins over `coverId`. */
  imageUrl?: string | null;
  /** Picks the fallback colour. */
  genreSlug?: string | null;
  /** `next/image` sizes, e.g. "(min-width: 768px) 200px, 40vw". */
  sizes: string;
  /** Set on the LCP image (book page hero). */
  priority?: boolean;
  className?: string;
}

/** Always 2:3. Real cover via next/image, or a typographic fallback when there isn't one. */
export function BookCover({
  title,
  authorNames,
  coverId,
  imageUrl,
  genreSlug,
  sizes,
  priority = false,
  className,
}: BookCoverProps) {
  const [failed, setFailed] = useState(false);
  const src = imageUrl ?? (coverId ? `https://covers.openlibrary.org/b/id/${coverId}-L.jpg` : null);

  return (
    <div
      className={cn(
        "@container relative aspect-[2/3] w-full overflow-hidden rounded-xs bg-surface-sunken shadow-book",
        className,
      )}
    >
      {src && !failed ? (
        <Image
          src={src}
          alt={`Cover of ${title}`}
          fill
          sizes={sizes}
          priority={priority}
          onError={() => setFailed(true)}
          className="object-cover"
        />
      ) : (
        <div
          role="img"
          aria-label={`${title} by ${authorNames}`}
          className={cn(
            "absolute inset-0 flex flex-col justify-between p-[9cqw] text-cover-text",
            coverColour(genreSlug ?? title),
          )}
        >
          <div aria-hidden className="grid gap-[4cqw]">
            <span className="h-px w-1/3 bg-cover-text/60" />
            <span className="line-clamp-5 font-serif text-[12cqw] leading-[1.08] font-medium text-balance">
              {title}
            </span>
          </div>
          <span
            aria-hidden
            className="line-clamp-2 text-[6.5cqw] leading-snug tracking-wider uppercase opacity-85"
          >
            {authorNames}
          </span>
        </div>
      )}
      {/* Spine shading on the left edge, over both real and fallback covers. */}
      <span
        aria-hidden
        className="pointer-events-none absolute inset-y-0 left-0 w-[5%] bg-linear-to-r from-black/25 to-transparent"
      />
    </div>
  );
}
