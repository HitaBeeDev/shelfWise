"use client";

import { useQuery } from "@tanstack/react-query";

import { endpoint } from "@/lib/api/endpoint";
import { authorKeys } from "@/lib/query-keys/catalog-keys";

import type { WriterCard } from "./data/writer.types";
import { writerCard } from "./data/writer-card";

export function useWriter(slug: string, initial?: WriterCard) {
  const { data } = useQuery({
    queryKey: authorKeys.detail(slug),
    queryFn: ({ signal }) => endpoint("authors.get", { params: { slug }, signal }),
    staleTime: 10 * 60_000,
    enabled: !initial,
  });
  return { card: initial ?? (data ? writerCard(data) : null) };
}
