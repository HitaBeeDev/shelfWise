"use client";

import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { useMemo, useSyncExternalStore } from "react";

import { endpoint } from "@/lib/api/endpoint";
import { searchKeys } from "@/lib/query-keys/catalog-keys";
import { readRecentSearches } from "@/lib/recent-searches/read-recent-searches";
import { recentSearchesSnapshot } from "@/lib/recent-searches/recent-searches-snapshot";
import { subscribeRecentSearches } from "@/lib/recent-searches/subscribe-recent-searches";
import { useDebounced } from "@/lib/use-debounced";

import { DEBOUNCE_MS, SUGGEST_MIN_LENGTH } from "./SearchBar.constants";
import type { SearchBarProps } from "./SearchBar.types";
import { toEmptyOptions } from "./to-empty-options";
import { toOptions } from "./to-options";

interface SuggestionInput {
  value: string;
  open: boolean;
  examples: NonNullable<SearchBarProps["examples"]>;
  editorial: boolean;
}

export function useSearchSuggestions({ value, open, examples, editorial }: SuggestionInput) {
  const q = useDebounced(value.trim(), DEBOUNCE_MS);
  const enabled = open && q.length >= SUGGEST_MIN_LENGTH;
  const { data, isPlaceholderData, isFetching, isError, refetch } = useQuery({
    queryKey: searchKeys.suggestions(q),
    queryFn: ({ signal }) => endpoint("search.suggest", { query: { q }, signal }),
    enabled,
    staleTime: 60_000,
    placeholderData: keepPreviousData,
  });

  const empty = value.trim() === "";
  const recentRaw = useSyncExternalStore(subscribeRecentSearches, recentSearchesSnapshot, () => "");
  // eslint-disable-next-line react-hooks/exhaustive-deps -- re-read only when storage changed
  const recent = useMemo(() => readRecentSearches(), [recentRaw]);
  const { data: popular } = useQuery({
    queryKey: searchKeys.popular(),
    queryFn: ({ signal }) => endpoint("search.popular", { signal }),
    enabled: open && empty && examples.length === 0,
    staleTime: 10 * 60_000,
  });

  const options = empty
    ? open
      ? toEmptyOptions(recent, popular?.queries ?? [], examples)
      : []
    : enabled
      ? toOptions(q, data)
      : [];
  // Typed: more than the bare "Search for …" row. Empty: anything at all.
  const expanded = options.length > (empty ? 0 : 1);
  const typed = !empty && open && value.trim().length >= SUGGEST_MIN_LENGTH;
  const loading = editorial && typed && !data && isFetching;
  const noMatch =
    editorial &&
    typed &&
    enabled &&
    !isFetching &&
    !isPlaceholderData &&
    data !== undefined &&
    data.books.length + data.authors.length + data.genres.length === 0;
  const failed = editorial && typed && enabled && isError && !isFetching && data === undefined;

  return {
    q,
    data,
    isPlaceholderData,
    refetch,
    empty,
    options,
    expanded,
    loading,
    noMatch,
    failed,
  };
}
