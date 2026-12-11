"use client";

import type { AuthorDetail } from "@shelfwise/shared";
import { useQuery } from "@tanstack/react-query";

import { endpoint } from "@/lib/api";
import { authorKeys } from "@/lib/query-keys";

import { type WriterCard, writerCard } from "./writers";

export function useWriter(slug: string, initial?: WriterCard) {
  const query = useQuery({
    queryKey: authorKeys.detail(slug),
    queryFn: ({ signal }) => endpoint("authors.get", { params: { slug }, signal }),
    staleTime: 10 * 60_000,
    enabled: !initial,
  });
  const detail: AuthorDetail | undefined = query.data;
  return { card: initial ?? (detail ? writerCard(detail) : null), query };
}
