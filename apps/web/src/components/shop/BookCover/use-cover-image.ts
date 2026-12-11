"use client";

import { coverImageUrl } from "@shelfwise/shared";
import { useEffect, useState } from "react";

import type { BookCoverProps } from "./BookCover.types";

/**
 * How long the page's main cover (`priority`) may take before the typographic cover takes
 * its place. A cover that's cached shows at once; one that has to come from Open Library
 * while it's down would otherwise keep the page loading for 7s (next/image's own limit).
 */
const PRIORITY_COVER_TIMEOUT_MS = 3_000;

type CoverSource = Pick<BookCoverProps, "coverId" | "imageUrl" | "priority" | "coverSize">;

export function useCoverImage({
  coverId,
  imageUrl,
  priority = false,
  coverSize = "L",
}: CoverSource) {
  const [failed, setFailed] = useState(false);
  const [loaded, setLoaded] = useState(false);
  const src = coverImageUrl({ coverUrl: imageUrl ?? null, coverId: coverId ?? null }, coverSize);

  // Only the main cover: lazy covers further down start loading when scrolled to.
  useEffect(() => {
    if (!priority || !src || loaded || failed) return;
    const timer = setTimeout(() => setFailed(true), PRIORITY_COVER_TIMEOUT_MS);
    return () => clearTimeout(timer);
  }, [priority, src, loaded, failed]);

  return {
    src: failed ? null : src,
    onLoad: () => setLoaded(true),
    onError: () => setFailed(true),
  };
}
