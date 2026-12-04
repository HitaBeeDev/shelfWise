"use client";

import { coverImageUrl, type CoverSize } from "@shelfwise/shared";
import Image from "next/image";
import { useEffect, useState } from "react";

import { useT } from "@/i18n/client";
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
  /**
   * "stage": the cover stands at its own proportions on a fixed 4:5 stage instead of
   * being cropped to 2:3. Covers from different publishers and decades differ in shape;
   * on a stage they line up like books on a shelf, bottoms level, nothing cut off.
   */
  variant?: "fill" | "stage";
  /**
   * "contain": the whole artwork, never cropped, sitting at the bottom of the 2:3 box with
   * its own shadow (for covers shown large on coloured fields). "cover" (default) fills it.
   */
  fit?: "cover" | "contain";
  className?: string;
}

/**
 * How long the page's main cover (`priority`) may take before the typographic cover takes
 * its place. A cover that's cached shows at once; one that has to come from Open Library
 * while it's down would otherwise keep the page loading for 7s (next/image's own limit).
 */
const PRIORITY_COVER_TIMEOUT_MS = 3_000;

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
  variant = "fill",
  fit = "cover",
  className,
}: BookCoverProps) {
  const [failed, setFailed] = useState(false);
  const [loaded, setLoaded] = useState(false);
  const t = useT();
  const src = coverImageUrl({ coverUrl: imageUrl ?? null, coverId: coverId ?? null }, coverSize);

  // Only the main cover: lazy covers further down start loading when scrolled to.
  useEffect(() => {
    if (!priority || !src || loaded || failed) return;
    const timer = setTimeout(() => setFailed(true), PRIORITY_COVER_TIMEOUT_MS);
    return () => clearTimeout(timer);
  }, [priority, src, loaded, failed]);

  if (variant === "stage") {
    return (
      <div
        className={cn(
          "relative aspect-[10/11] w-full overflow-hidden rounded-md bg-surface-sunken/45",
          "transition-colors duration-(--motion-hover) group-hover:bg-surface-sunken/70",
          className,
        )}
      >
        <div className="absolute inset-x-[12%] top-[6%] bottom-[5%]">
          {src && !failed ? (
            <Image
              src={src}
              alt={t("common.coverOf", { title })}
              fill
              sizes={sizes}
              priority={priority}
              onLoad={() => setLoaded(true)}
              onError={() => setFailed(true)}
              // drop-shadow follows the painted cover, not the letterboxed box around it.
              className={cn(
                "origin-bottom object-contain object-bottom drop-shadow-[0_6px_8px_rgb(var(--shadow-color)/0.18)]",
                "transition-[scale,filter] duration-500 ease-emphasis motion-reduce:transition-none",
                "group-hover:scale-[1.035] group-hover:drop-shadow-[0_12px_16px_rgb(var(--shadow-color)/0.24)]",
              )}
            />
          ) : (
            <div className="@container absolute bottom-0 left-1/2 aspect-[2/3] h-full max-w-full -translate-x-1/2 shadow-book">
              <FallbackCover title={title} authorNames={authorNames} genreSlug={genreSlug} />
            </div>
          )}
        </div>
      </div>
    );
  }

  if (fit === "contain" && src && !failed) {
    return (
      <div className={cn("relative aspect-[2/3] w-full", className)}>
        <Image
          src={src}
          alt={t("common.coverOf", { title })}
          fill
          sizes={sizes}
          priority={priority}
          onLoad={() => setLoaded(true)}
          onError={() => setFailed(true)}
          // drop-shadow follows the painted cover, not the letterboxed box around it.
          className="object-contain object-bottom drop-shadow-[0_10px_16px_rgb(0_0_0/0.28)]"
        />
      </div>
    );
  }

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
          alt={t("common.coverOf", { title })}
          fill
          sizes={sizes}
          priority={priority}
          onLoad={() => setLoaded(true)}
          onError={() => setFailed(true)}
          className="object-cover"
        />
      ) : (
        <FallbackCover title={title} authorNames={authorNames} genreSlug={genreSlug} />
      )}
      {/* Spine shading on the left edge, over both real and fallback covers. */}
      <span
        aria-hidden
        className="pointer-events-none absolute inset-y-0 left-0 w-[5%] bg-linear-to-r from-black/25 to-transparent"
      />
      {/* Dark mode only (the token is transparent in light): a 1px edge inside the cover,
          so pale Open Library covers don't melt into the page (§3.5). */}
      <span
        aria-hidden
        className="pointer-events-none absolute inset-0 rounded-xs ring-1 ring-cover-ring ring-inset"
      />
    </div>
  );
}

/** No cover: title and author on a colour picked from the genre. */
function FallbackCover({
  title,
  authorNames,
  genreSlug,
}: Pick<BookCoverProps, "title" | "authorNames" | "genreSlug">) {
  const t = useT();
  return (
    <div
      role="img"
      aria-label={t("cover.byline", { title, authors: authorNames })}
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
  );
}
