"use client";

import { keepPreviousData, useQuery } from "@tanstack/react-query";

import { ErrorState } from "@/components/ui/ErrorState";
import { Pagination } from "@/components/ui/Pagination";
import { endpoint } from "@/lib/api/endpoint";
import { adminKeys } from "@/lib/query-keys/admin-keys";

import { ColumnHeader } from "../../table/ColumnHeader";
import { TableFrame } from "../../table/TableFrame";
import { TableLoading } from "../../table/TableLoading";
import { BookRow } from "./BookRow";
import { NoBooks } from "./NoBooks";
import { useBooksUrl } from "./use-books-url";

const PAGE_SIZE = 20;

export function BooksTable() {
  const { view, href } = useBooksUrl();
  const query = { q: view.q, active: view.active, page: view.page, limit: PAGE_SIZE };
  const books = useQuery({
    queryKey: adminKeys.books(query),
    queryFn: ({ signal }) => endpoint("admin.books.list", { query, signal }),
    placeholderData: keepPreviousData,
  });

  if (books.isPending) return <TableLoading label="Loading books…" rowClassName="h-16 w-full" />;
  if (books.isError) {
    return (
      <ErrorState
        error={books.error}
        title="Couldn't load books"
        onRetry={() => void books.refetch()}
      />
    );
  }
  const { items, pageInfo } = books.data;
  if (items.length === 0) return <NoBooks filtered={Boolean(view.q) || view.active !== "all"} />;

  return (
    <div className="grid gap-4">
      <p className="text-sm text-ink-muted" aria-live="polite">
        {pageInfo.totalItems} {pageInfo.totalItems === 1 ? "book" : "books"}
      </p>
      <TableFrame dimmed={books.isPlaceholderData}>
        <table className="w-full min-w-[48rem] text-left text-sm">
          <caption className="sr-only">Books. Open a title to edit it.</caption>
          <thead className="border-b border-line bg-surface-sunken text-xs text-ink-muted">
            <tr>
              <ColumnHeader>Book</ColumnHeader>
              <ColumnHeader>ISBN</ColumnHeader>
              <ColumnHeader>Format</ColumnHeader>
              <ColumnHeader numeric>Price</ColumnHeader>
              <ColumnHeader numeric>Stock</ColumnHeader>
              <ColumnHeader>Status</ColumnHeader>
              <ColumnHeader>Updated</ColumnHeader>
            </tr>
          </thead>
          <tbody className="divide-y divide-line">
            {items.map((book) => (
              <BookRow key={book.id} book={book} />
            ))}
          </tbody>
        </table>
      </TableFrame>
      <Pagination
        page={pageInfo.page}
        totalPages={pageInfo.totalPages}
        hrefForPage={(p) => href({ page: String(p) })}
        className="justify-self-center"
      />
    </div>
  );
}
