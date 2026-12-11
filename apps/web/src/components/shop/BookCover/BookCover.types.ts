"use client";

import { type CoverSize } from "@shelfwise/shared";

export interface BookCoverProps {
  title: string;
  authorNames: string;
  /** Requested by id, never by ISBN. */
  coverId?: number | null;
  /** Wins over `coverId`. */
  imageUrl?: string | null;
  genreSlug?: string | null;
  sizes: string;
  priority?: boolean;
  /**
   * Which Open Library size to fetch. "L" (~500px) for cards and the book page; "M"
   * (~180px) for thumbnails up to 96px: an admin table loads 20 at once, and on a cold
   * image cache each "L" made the server download ~30 KB to show 32px.
   */
  coverSize?: CoverSize;
  /**
   * "stage" keeps the cover's own proportions on a 4:5 stage, since covers differ in shape;
   * they line up like books on a shelf, nothing cut off.
   */
  variant?: "fill" | "stage";
  /**
   */
  fit?: "cover" | "contain";
  className?: string;
}
