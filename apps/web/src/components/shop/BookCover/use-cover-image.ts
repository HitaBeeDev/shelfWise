"use client";

import { coverImageUrl } from "@shelfwise/shared";
import { useState } from "react";

import type { BookCoverProps } from "./BookCover.types";

type CoverSource = Pick<BookCoverProps, "coverId" | "imageUrl" | "coverSize">;

/** `loaded` is false for seconds on a first visit: Open Library serves covers slowly. */
export function useCoverImage({ coverId, imageUrl, coverSize = "L" }: CoverSource) {
  const [failed, setFailed] = useState(false);
  const [loaded, setLoaded] = useState(false);
  const src = coverImageUrl({ coverUrl: imageUrl ?? null, coverId: coverId ?? null }, coverSize);

  return {
    src: failed ? null : src,
    loaded,
    onLoad: () => setLoaded(true),
    onError: () => setFailed(true),
  };
}
