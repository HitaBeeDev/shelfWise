"use client";

import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { useEffect, useState } from "react";

import { endpoint } from "@/lib/api/endpoint";
import { searchKeys } from "@/lib/query-keys/catalog-keys";

import { DEBOUNCE_MS, MIN_QUERY } from "./discovery.constants";

export function useAuthorSearch() {
  const [value, setValue] = useState("");
  const [q, setQ] = useState("");
  useEffect(() => {
    const timer = setTimeout(() => setQ(value.trim().replace(/\s+/g, " ")), DEBOUNCE_MS);
    return () => clearTimeout(timer);
  }, [value]);

  const searching = q.length >= MIN_QUERY;
  const search = useQuery({
    queryKey: searchKeys.suggestions(q),
    queryFn: ({ signal }) => endpoint("search.suggest", { query: { q }, signal }),
    enabled: searching,
    staleTime: 60_000,
    placeholderData: keepPreviousData,
  });

  return { value, setValue, q, searching, search };
}
