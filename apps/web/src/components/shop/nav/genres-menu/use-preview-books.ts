"use client";

import type { BookListQueryInput } from "@shelfwise/shared";
import { useQuery } from "@tanstack/react-query";

import { endpoint } from "@/lib/api/endpoint";
import { bookKeys } from "@/lib/query-keys/catalog-keys";

/** Two covers for one genre, requested only once its preview is on screen. */
export function usePreviewBooks(genre: string, enabled: boolean) {
  const query: BookListQueryInput = { genre, sort: "bestselling", inStock: true, limit: 8 };
  const { data } = useQuery({
    queryKey: bookKeys.list(query),
    queryFn: ({ signal }) => endpoint("books.list", { query, signal }),
    select: ({ items }) =>
      items.filter((b) => b.coverId !== null || b.coverUrl !== null).slice(0, 2),
    enabled,
    retry: false,
    staleTime: 60 * 60_000,
  });
  return data ?? [];
}
