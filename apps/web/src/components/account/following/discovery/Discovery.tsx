"use client";

import { useId } from "react";

import type { WriterCard } from "../data/writer.types";
import { AuthorSearchField } from "./AuthorSearchField";
import { SearchResults } from "./SearchResults";
import { StarterWriters } from "./StarterWriters";
import { useAuthorSearch } from "./useAuthorSearch";

/**
 * Uses the shop's own author search, no outside service. Before anything is typed it shows
 * the writers with the most books here, labelled as exactly that.
 */
export function Discovery({
  starters,
  title,
  columns = 1,
}: {
  starters: Promise<WriterCard[] | null>;
  title: string;
  columns?: 1 | 2;
}) {
  const id = useId();
  const { value, setValue, q, searching, search } = useAuthorSearch();

  return (
    <section aria-labelledby={`${id}-title`} className="grid content-start gap-3">
      <div className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1">
        <h2
          id={`${id}-title`}
          className="text-[0.6875rem] font-semibold tracking-[0.1em] uppercase"
        >
          {title}
        </h2>
      </div>
      <AuthorSearchField id={id} value={value} onChange={setValue} />

      <div aria-live="polite" aria-busy={searching && search.isFetching ? true : undefined}>
        {searching ? (
          <SearchResults
            q={q}
            authors={search.data?.authors ?? null}
            failed={search.isError}
            dim={search.isFetching && search.isPlaceholderData}
            onRetry={() => void search.refetch()}
            columns={columns}
          />
        ) : (
          <StarterWriters starters={starters} columns={columns} />
        )}
      </div>
    </section>
  );
}
