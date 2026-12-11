"use client";

import { useInfiniteQuery } from "@tanstack/react-query";

import { endpoint } from "@/lib/api/endpoint";
import { bookKeys } from "@/lib/query-keys/catalog-keys";

const PAGE_SIZE = 5;

export function useBookReviews(slug: string) {
  return useInfiniteQuery({
    queryKey: bookKeys.reviews(slug),
    queryFn: ({ pageParam, signal }) =>
      endpoint("books.reviews", {
        params: { slug },
        query: { page: pageParam, limit: PAGE_SIZE },
        signal,
      }),
    initialPageParam: 1,
    getNextPageParam: (last) =>
      last.pageInfo.page < last.pageInfo.totalPages ? last.pageInfo.page + 1 : undefined,
  });
}
