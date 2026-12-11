"use client";

import { useT } from "@/i18n/client/use-t";
import { cn } from "@/lib/utils";

import { SearchBooksLink } from "./SearchBooksLink";
import { SearchError } from "./SearchError";
import { WriterRow } from "./WriterRow";
import { WriterRows } from "./WriterRows";
import { WriterRowsSkeleton } from "./WriterRowsSkeleton";

export function SearchResults({
  q,
  authors,
  failed,
  dim,
  onRetry,
  columns,
}: {
  q: string;
  authors: { slug: string; name: string }[] | null;
  failed: boolean;
  dim: boolean;
  onRetry: () => void;
  columns: 1 | 2;
}) {
  const t = useT();
  if (failed && !authors) return <SearchError onRetry={onRetry} />;
  if (!authors) return <WriterRowsSkeleton />;
  return (
    // A new set of rows per answer, so it rises in; the field above never moves.
    <div
      key={`${q}:${authors.map((a) => a.slug).join(",")}`}
      data-wl-in=""
      className={cn("grid gap-2 transition-opacity duration-100", dim && "opacity-50")}
    >
      <p className="text-xs text-ink-muted">
        {authors.length === 0
          ? t("circle.noResults")
          : t(authors.length === 1 ? "circle.results.one" : "circle.results.other", {
              count: authors.length,
              q,
            })}
      </p>
      {authors.length > 0 && (
        <WriterRows columns={columns}>
          {authors.map((a, i) => (
            <WriterRow key={a.slug} slug={a.slug} name={a.name} index={i} />
          ))}
        </WriterRows>
      )}
      <SearchBooksLink q={q} />
    </div>
  );
}
