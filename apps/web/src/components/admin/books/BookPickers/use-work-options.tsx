"use client";

import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { useState } from "react";

import { endpoint } from "@/lib/api/endpoint";
import { adminKeys } from "@/lib/query-keys/admin-keys";
import { FORMAT_LABEL } from "@/lib/routes";
import { useDebounced } from "@/lib/use-debounced";

import type { ComboboxOption } from "../combobox/combobox.types";

/** One option per work: editions of the same work would otherwise repeat. */
export function useWorkOptions(enabled: boolean, currentWorkId: string | undefined) {
  const [text, setText] = useState("");
  const q = useDebounced(text.trim(), 250);
  const search = useQuery({
    queryKey: adminKeys.books({ q, limit: 10 }),
    queryFn: ({ signal }) =>
      endpoint("admin.books.list", { query: { q, limit: 10, active: "all" }, signal }),
    enabled: enabled && q.length > 0,
    placeholderData: keepPreviousData,
  });
  const seen = new Set<string>();
  const options: ComboboxOption[] = (q === text.trim() ? (search.data?.items ?? []) : [])
    .filter((b) => b.workId !== currentWorkId && !seen.has(b.workId) && seen.add(b.workId))
    .map((b) => ({
      id: b.workId,
      text: `${b.title} by ${b.authorNames}`,
      label: <span className="font-medium">{b.title}</span>,
      hint: `${b.authorNames} · ${FORMAT_LABEL[b.format]} · ${b.isbn}`,
    }));
  return { text, setText, options, searching: search.isFetching };
}
