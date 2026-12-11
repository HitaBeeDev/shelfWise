"use client";

import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { useState } from "react";

import { endpoint } from "@/lib/api/endpoint";
import { adminKeys } from "@/lib/query-keys/admin-keys";
import { FORMAT_LABEL } from "@/lib/routes";
import { useDebounced } from "@/lib/use-debounced";

import type { ComboboxOption } from "../../books/combobox/combobox.types";

/** Books matching what's typed, minus those already chosen; stale results are never shown. */
export function useBookSearch(chosen: Set<string>) {
  const [text, setText] = useState("");
  const q = useDebounced(text.trim(), 250);
  const search = useQuery({
    queryKey: adminKeys.books({ q, limit: 10 }),
    queryFn: ({ signal }) =>
      endpoint("admin.books.list", { query: { q, limit: 10, active: "all" }, signal }),
    enabled: q.length > 0,
    placeholderData: keepPreviousData,
  });
  const options: ComboboxOption[] = (q === text.trim() ? (search.data?.items ?? []) : [])
    .filter((b) => !chosen.has(b.id))
    .map((b) => ({
      id: b.id,
      text: b.title,
      label: <span className="font-medium">{b.title}</span>,
      hint: `${b.authorNames} · ${FORMAT_LABEL[b.format]} · ${b.isbn}${b.isActive ? "" : " · not in the shop"}`,
    }));
  return {
    text,
    setText,
    options,
    loading: search.isFetching,
    find: (id: string) => search.data?.items.find((b) => b.id === id),
  };
}
