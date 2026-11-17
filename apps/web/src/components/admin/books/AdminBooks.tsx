"use client";

import { keepPreviousData, useQuery } from "@tanstack/react-query";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useId, useState } from "react";

import { BookCover } from "@/components/shop/BookCover";
import { formatCents } from "@/components/shop/PriceTag";
import { Badge } from "@/components/ui/Badge";
import { buttonClasses } from "@/components/ui/Button";
import { EmptyState } from "@/components/ui/EmptyState";
import { ErrorState } from "@/components/ui/ErrorState";
import { Input } from "@/components/ui/Input";
import { Pagination } from "@/components/ui/Pagination";
import { Select } from "@/components/ui/Select";
import { Skeleton, SkeletonGroup } from "@/components/ui/Skeleton";
import { endpoint } from "@/lib/api";
import { formatDate } from "@/lib/order-status";
import { adminKeys } from "@/lib/query-keys";
import { FORMAT_LABEL, routes } from "@/lib/routes";
import { cn } from "@/lib/utils";

const PAGE_SIZE = 20;
const ACTIVE = ["all", "true", "false"] as const;
type Active = (typeof ACTIVE)[number];

/** `?q=…&active=false&page=2`, so a filtered list can be bookmarked. */
function useBooksUrl() {
  const router = useRouter();
  const params = useSearchParams();
  const page = Number(params.get("page"));
  const activeParam = params.get("active");
  const view = {
    q: params.get("q")?.trim() || undefined,
    active: (ACTIVE as readonly string[]).includes(activeParam ?? "")
      ? (activeParam as Active)
      : "all",
    page: Number.isInteger(page) && page > 0 ? page : 1,
  };
  const href = (changes: Partial<Record<"q" | "active" | "page", string | undefined>>) => {
    const next = new URLSearchParams(params);
    for (const [k, v] of Object.entries(changes)) {
      if (!v || (k === "active" && v === "all") || (k === "page" && v === "1")) next.delete(k);
      else next.set(k, v);
    }
    if (!("page" in changes)) next.delete("page");
    const s = next.toString();
    return s ? `${routes.admin.books()}?${s}` : routes.admin.books();
  };
  return { view, href, set: (c: Parameters<typeof href>[0]) => router.replace(href(c)) };
}

function Toolbar() {
  const { view, set } = useBooksUrl();
  const [text, setText] = useState(view.q ?? "");
  const ids = { q: useId(), active: useId() };

  useEffect(() => {
    const next = text.trim();
    if (next === (view.q ?? "")) return;
    const timer = setTimeout(() => set({ q: next || undefined }), 300);
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- `set` is rebuilt every render
  }, [text, view.q]);

  return (
    <div role="search" aria-label="Filter books" className="grid gap-3 sm:grid-cols-[1fr_12rem]">
      <div className="grid gap-1.5">
        <label
          htmlFor={ids.q}
          className="text-xs font-semibold tracking-wider text-ink-muted uppercase"
        >
          Search
        </label>
        <Input
          id={ids.q}
          type="search"
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder="Title, author or ISBN"
          autoComplete="off"
        />
      </div>
      <div className="grid gap-1.5">
        <label
          htmlFor={ids.active}
          className="text-xs font-semibold tracking-wider text-ink-muted uppercase"
        >
          Show
        </label>
        <Select
          id={ids.active}
          value={view.active}
          onChange={(e) => set({ active: e.target.value })}
        >
          <option value="all">All books</option>
          <option value="true">Active only</option>
          <option value="false">Inactive only</option>
        </Select>
      </div>
    </div>
  );
}

function BooksTable() {
  const { view, href } = useBooksUrl();
  const query = { q: view.q, active: view.active, page: view.page, limit: PAGE_SIZE };
  const books = useQuery({
    queryKey: adminKeys.books(query),
    queryFn: ({ signal }) => endpoint("admin.books.list", { query, signal }),
    placeholderData: keepPreviousData,
  });

  if (books.isPending) {
    return (
      <SkeletonGroup label="Loading books…" className="grid gap-2">
        {Array.from({ length: 8 }, (_, i) => (
          <Skeleton key={i} className="h-16 w-full" />
        ))}
      </SkeletonGroup>
    );
  }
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
  if (items.length === 0) {
    const filtered = Boolean(view.q) || view.active !== "all";
    return (
      <EmptyState
        title={filtered ? "No books match" : "No books yet"}
        description={
          filtered ? "Try another search or show all books." : "Add the first book to the shop."
        }
        action={
          filtered ? undefined : (
            <Link href={routes.admin.newBook()} className={buttonClasses({})}>
              New book
            </Link>
          )
        }
      />
    );
  }

  return (
    <div className="grid gap-4">
      <p className="text-sm text-ink-muted" aria-live="polite">
        {pageInfo.totalItems} {pageInfo.totalItems === 1 ? "book" : "books"}
      </p>
      <div
        className={cn(
          "overflow-x-auto rounded-md border border-line bg-surface transition-opacity",
          books.isPlaceholderData && "opacity-60",
        )}
        aria-busy={books.isPlaceholderData}
      >
        <table className="w-full min-w-[48rem] text-left text-sm">
          <caption className="sr-only">Books. Open a title to edit it.</caption>
          <thead className="border-b border-line bg-surface-sunken text-xs text-ink-muted">
            <tr>
              <th scope="col" className="px-4 py-2.5 font-medium">
                Book
              </th>
              <th scope="col" className="px-4 py-2.5 font-medium">
                ISBN
              </th>
              <th scope="col" className="px-4 py-2.5 font-medium">
                Format
              </th>
              <th scope="col" className="px-4 py-2.5 text-right font-medium">
                Price
              </th>
              <th scope="col" className="px-4 py-2.5 text-right font-medium">
                Stock
              </th>
              <th scope="col" className="px-4 py-2.5 font-medium">
                Status
              </th>
              <th scope="col" className="px-4 py-2.5 font-medium">
                Updated
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-line">
            {items.map((book) => (
              <tr key={book.id} className="hover:bg-surface-sunken">
                <th scope="row" className="px-4 py-2.5 font-normal">
                  <div className="flex items-center gap-3">
                    <BookCover
                      title={book.title}
                      authorNames={book.authorNames}
                      coverId={book.coverId}
                      imageUrl={book.coverUrl}
                      genreSlug={book.genre.slug}
                      sizes="32px"
                      coverSize="M"
                      className="w-8 shrink-0"
                    />
                    <div className="grid min-w-0 gap-0.5">
                      <Link
                        href={routes.admin.book(book.id)}
                        className="truncate font-medium text-ink underline-offset-4 hover:underline"
                      >
                        {book.title}
                      </Link>
                      <span className="truncate text-xs text-ink-muted">{book.authorNames}</span>
                    </div>
                  </div>
                </th>
                <td className="px-4 py-2.5 font-mono text-xs">{book.isbn}</td>
                <td className="px-4 py-2.5">{FORMAT_LABEL[book.format]}</td>
                <td className="px-4 py-2.5 text-right tabular-nums">
                  {formatCents(book.priceCents)}
                </td>
                <td
                  className={cn(
                    "px-4 py-2.5 text-right tabular-nums",
                    book.stock === 0 && "font-medium text-danger",
                  )}
                >
                  {book.stock}
                </td>
                <td className="px-4 py-2.5">
                  {book.isActive ? (
                    <Badge variant="success">Active</Badge>
                  ) : (
                    <Badge variant="outline">Inactive</Badge>
                  )}
                </td>
                <td className="px-4 py-2.5 whitespace-nowrap text-ink-muted">
                  {formatDate(book.updatedAt)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <Pagination
        page={pageInfo.page}
        totalPages={pageInfo.totalPages}
        hrefForPage={(p) => href({ page: String(p) })}
        className="justify-self-center"
      />
    </div>
  );
}

export function AdminBooks() {
  return (
    <div className="grid gap-6">
      <Toolbar />
      <BooksTable />
    </div>
  );
}
