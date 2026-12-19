"use client";

import { cn } from "@/lib/utils";

import type { BookCoverProps } from "./BookCover.types";
import { CoverImage } from "./CoverImage";
import { FallbackCover } from "./FallbackCover";
import { StageCover } from "./StageCover";
import { useCoverImage } from "./use-cover-image";

export function BookCover(props: BookCoverProps) {
  const {
    title,
    authorNames,
    genreSlug,
    sizes,
    priority = false,
    variant = "fill",
    fit = "cover",
    className,
  } = props;
  const { src, loaded, onLoad, onError } = useCoverImage(props);
  const image = { title, sizes, priority, onLoad, onError };
  const fallback = <FallbackCover title={title} authorNames={authorNames} genreSlug={genreSlug} />;
  // The typographic cover stands in until the real one has arrived, and for good without one.
  const standIn = !src ? fallback : loaded ? null : <div aria-hidden>{fallback}</div>;

  if (variant === "stage") {
    return (
      <StageCover className={className}>
        {standIn && (
          <div className="@container absolute bottom-0 left-1/2 aspect-[2/3] h-full max-w-full -translate-x-1/2 shadow-book">
            {standIn}
          </div>
        )}
        {src && (
          <CoverImage
            {...image}
            src={src}
            // drop-shadow follows the painted cover, not the letterboxed box around it.
            className={cn(
              "origin-bottom object-contain object-bottom drop-shadow-[0_6px_8px_rgb(var(--shadow-color)/0.18)]",
              "transition-[scale,filter] duration-500 ease-emphasis motion-reduce:transition-none",
              "group-hover:scale-[1.035] group-hover:drop-shadow-[0_12px_16px_rgb(var(--shadow-color)/0.24)]",
            )}
          />
        )}
      </StageCover>
    );
  }

  if (fit === "contain" && src) {
    return (
      <div className={cn("@container relative aspect-[2/3] w-full", className)}>
        {standIn}
        <CoverImage
          {...image}
          src={src}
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
      {standIn}
      {src && <CoverImage {...image} src={src} className="object-cover" />}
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
