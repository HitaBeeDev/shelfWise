"use client";

import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { useState } from "react";

import { endpoint } from "@/lib/api/endpoint";
import { adminKeys } from "@/lib/query-keys/admin-keys";
import { useDebounced } from "@/lib/use-debounced";

import type { ComboboxOption } from "../combobox/combobox.types";
import { CREATE } from "./BookPickers.constants";

/** Matching authors not yet on the book, then "Create author …" unless the name exists. */
export function useAuthorOptions(chosen: Set<string>) {
  const [text, setText] = useState("");
  const q = useDebounced(text.trim(), 250);
  const search = useQuery({
    queryKey: [...adminKeys.all, "author-search", q],
    queryFn: ({ signal }) => endpoint("admin.authors.search", { query: { q }, signal }),
    enabled: q.length > 0,
    placeholderData: keepPreviousData,
  });
  const typed = text.trim();
  const results = (q === typed ? search.data?.items : undefined) ?? [];
  const exact = results.some((a) => a.name.toLowerCase() === typed.toLowerCase());
  const create: ComboboxOption = {
    id: CREATE,
    text: `Create author ${typed}`,
    label: (
      <span>
        Create author <strong className="font-medium">“{typed}”</strong>
      </span>
    ),
  };
  const options: ComboboxOption[] = [
    ...results
      .filter((a) => !chosen.has(a.id))
      .map((a) => ({ id: a.id, label: a.name, text: a.name })),
    ...(typed && !exact ? [create] : []),
  ];
  return { text, setText, typed, options, searching: search.isFetching };
}
