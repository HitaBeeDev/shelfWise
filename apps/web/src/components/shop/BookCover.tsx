"use client";

import { coverImageUrl, type CoverSize } from "@shelfwise/shared";
import Image from "next/image";
import { useState } from "react";

import { coverColour } from "@/lib/cover-colour";
import { cn } from "@/lib/utils";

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
  /**
   * Which Open Library size to fetch. "L" (~500px) for cards and the book page; "M"
   * (~180px) for thumbnails up to 96px: an admin table loads 20 at once, and on a cold
   * image cache each "L" made the server download ~30 KB to show 32px.
   */
  coverSize?: CoverSize;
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
  coverSize = "L",
  className,
}: BookCoverProps) {
  const [failed, setFailed] = useState(false);
  const src = coverImageUrl({ coverUrl: imageUrl ?? null, coverId: coverId ?? null }, coverSize);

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
