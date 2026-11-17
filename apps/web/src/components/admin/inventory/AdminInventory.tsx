"use client";

import type { InventoryRow, UpdateStockInput } from "@shelfwise/shared";
import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { type FormEvent, useId, useState } from "react";

import { BookCover } from "@/components/shop/BookCover";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Checkbox } from "@/components/ui/Checkbox";
import { EmptyState } from "@/components/ui/EmptyState";
import { ErrorState } from "@/components/ui/ErrorState";
import { Pagination } from "@/components/ui/Pagination";
import { Skeleton, SkeletonGroup } from "@/components/ui/Skeleton";
import { useToast } from "@/components/ui/Toast";
import { endpoint } from "@/lib/api";
import { ApiError } from "@/lib/api-error";
import { adminKeys } from "@/lib/query-keys";
import { routes } from "@/lib/routes";
import { cn } from "@/lib/utils";

const PAGE_SIZE = 25;

type Query = { lowStockOnly: "true" | "false"; page: number; limit: number };

function useInventoryUrl() {
  const router = useRouter();
  const params = useSearchParams();
  const page = Number(params.get("page"));
  const query: Query = {
    lowStockOnly: params.get("low") === "1" ? "true" : "false",
    page: Number.isInteger(page) && page > 0 ? page : 1,
    limit: PAGE_SIZE,
  };
  const href = (changes: { low?: boolean; page?: number }) => {
    const low = changes.low ?? query.lowStockOnly === "true";
    const p = "low" in changes ? 1 : (changes.page ?? query.page);
    return routes.admin.inventory({ lowOnly: low, page: p });
  };
  return { query, href, go: (c: Parameters<typeof href>[0]) => router.replace(href(c)) };
}

/** Sold out, at/below threshold, or fine. */
export function stockLevel(row: Pick<InventoryRow, "stock" | "lowStockThreshold">) {
  if (row.stock === 0) return { label: "Sold out", tone: "danger" } as const;
  if (row.stock <= row.lowStockThreshold) return { label: "Low", tone: "warning" } as const;
  return { label: "In stock", tone: "success" } as const;
}

/** PATCH one row; the response replaces the row in place (no refetch, so it doesn't jump). */
function useStockUpdate(row: InventoryRow, query: Query) {
  const queryClient = useQueryClient();
  const toast = useToast();
  return useMutation({
    mutationFn: (input: UpdateStockInput) =>
      endpoint("admin.inventory.update", { params: { productId: row.id }, body: input }),
    onSuccess: (updated, input) => {
      queryClient.setQueryData(
        adminKeys.inventory(query),
        (page: { items: InventoryRow[] } | undefined) =>
          page && {
            ...page,
            items: page.items.map((r) => (r.id === updated.id ? updated : r)),
          },
      );
      // Other inventory pages/filters, the KPIs (low-stock count) and the books table.
      void queryClient.invalidateQueries({
        queryKey: adminKeys.all,
        predicate: (q) => !isSame(q.queryKey, query),
      });
      toast({
        title:
          input.mode === "add"
            ? `Added ${input.quantity} · now ${updated.stock} in stock`
            : input.mode === "threshold"
              ? `Alert threshold set to ${updated.lowStockThreshold}`
              : `Stock set to ${updated.stock}`,
        description: updated.title,
        variant: "success",
      });
    },
    onError: (error) =>
      toast({
        title: "Couldn't update stock",
        description: error instanceof ApiError ? error.message : undefined,
        variant: "error",
      }),
  });
}

function isSame(key: readonly unknown[], query: Query) {
  return JSON.stringify(key) === JSON.stringify(adminKeys.inventory(query));
}

/** Whole number ≥ min from a text field, or null. */
function readCount(value: string, min: number): number | null {
  const n = Number(value.trim());
  return value.trim() !== "" && Number.isInteger(n) && n >= min && n <= 100_000 ? n : null;
}

const smallInput =
  "h-8 w-16 rounded-sm border border-line-strong bg-surface px-2 text-right text-sm tabular-nums focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring/25 focus-visible:outline-none aria-invalid:border-danger";

function RestockCell({ row, query }: { row: InventoryRow; query: Query }) {
  const mutation = useStockUpdate(row, query);
  const [value, setValue] = useState("");
  const [invalid, setInvalid] = useState(false);
  const id = useId();

  const submit = (e: FormEvent) => {
    e.preventDefault();
    const quantity = readCount(value, 1);
    if (quantity === null) {
      setInvalid(true);
      return;
    }
    setInvalid(false);
    mutation.mutate({ mode: "add", quantity }, { onSuccess: () => setValue("") });
  };

  return (
    <form onSubmit={submit} className="flex items-center justify-end gap-1.5">
      <label htmlFor={id} className="sr-only">
        Copies to add to {row.title}
      </label>
      <input
        id={id}
        inputMode="numeric"
        placeholder="+0"
        value={value}
        onChange={(e) => {
          setValue(e.target.value);
          setInvalid(false);
        }}
        aria-invalid={invalid || undefined}
        title={invalid ? "Enter a whole number from 1" : undefined}
        className={smallInput}
      />
      <Button type="submit" size="sm" variant="secondary" loading={mutation.isPending}>
        Add
      </Button>
    </form>
  );
}

function ThresholdCell({ row, query }: { row: InventoryRow; query: Query }) {
  const mutation = useStockUpdate(row, query);
  const [value, setValue] = useState(String(row.lowStockThreshold));
  const [invalid, setInvalid] = useState(false);
  const id = useId();

  const save = () => {
    const threshold = readCount(value, 0);
    if (threshold === null) {
      setInvalid(true);
      return;
    }
    setInvalid(false);
    if (threshold === row.lowStockThreshold) return;
    mutation.mutate(
      { mode: "threshold", lowStockThreshold: threshold },
      { onError: () => setValue(String(row.lowStockThreshold)) },
    );
  };

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        save();
      }}
      className="flex justify-end"
    >
      <label htmlFor={id} className="sr-only">
        Low-stock alert threshold for {row.title}
      </label>
      <input
        id={id}
        inputMode="numeric"
        value={value}
        onChange={(e) => {
          setValue(e.target.value);
          setInvalid(false);
        }}
        onBlur={save}
        onKeyDown={(e) => {
          if (e.key === "Escape") {
            setValue(String(row.lowStockThreshold));
            setInvalid(false);
          }
        }}
        aria-invalid={invalid || undefined}
        aria-busy={mutation.isPending}
        title={invalid ? "Enter a whole number from 0" : "Saves when you leave the field"}
        className={cn(smallInput, mutation.isPending && "opacity-60")}
      />
    </form>
  );
}

function InventoryTable() {
  const { query, href } = useInventoryUrl();
  const inventory = useQuery({
    queryKey: adminKeys.inventory(query),
    queryFn: ({ signal }) => endpoint("admin.inventory.list", { query, signal }),
    placeholderData: keepPreviousData,
  });

  if (inventory.isPending) {
    return (
      <SkeletonGroup label="Loading stock levels…" className="grid gap-2">
        {Array.from({ length: 8 }, (_, i) => (
          <Skeleton key={i} className="h-14 w-full" />
        ))}
      </SkeletonGroup>
    );
  }
  if (inventory.isError) {
    return (
      <ErrorState
        error={inventory.error}
        title="Couldn't load stock levels"
        onRetry={() => void inventory.refetch()}
      />
    );
  }

  const { items, pageInfo } = inventory.data;
  if (items.length === 0) {
    return query.lowStockOnly === "true" ? (
      <EmptyState
        title="Nothing is running low"
        description="Every book is above its alert threshold."
      />
    ) : (
      <EmptyState title="No books yet" description="Books you add show up here with their stock." />
    );
  }

  return (
    <div className="grid gap-4">
      <p className="text-sm text-ink-muted" aria-live="polite">
        {pageInfo.totalItems} {pageInfo.totalItems === 1 ? "book" : "books"}, lowest stock first
      </p>
      <div
        className={cn(
          // relative: the visually hidden input labels are absolutely positioned; without a
          // positioned ancestor they escaped this scroll box and widened the whole page.
          "relative overflow-x-auto rounded-md border border-line bg-surface transition-opacity",
          inventory.isPlaceholderData && "opacity-60",
        )}
        aria-busy={inventory.isPlaceholderData}
      >
        <table className="w-full min-w-[46rem] text-left text-sm">
          <caption className="sr-only">
            Stock per book. Add copies to restock, or change the alert threshold.
          </caption>
          <thead className="border-b border-line bg-surface-sunken text-xs text-ink-muted">
            <tr>
              <th scope="col" className="px-4 py-2.5 font-medium">
                Book
              </th>
              <th scope="col" className="px-4 py-2.5 text-right font-medium">
                In stock
              </th>
              <th scope="col" className="px-4 py-2.5 text-right font-medium">
                <span title="Copies held for orders whose payment is authorised but not yet captured">
                  Reserved
                </span>
              </th>
              <th scope="col" className="px-4 py-2.5 text-right font-medium">
                Alert at
              </th>
              <th scope="col" className="px-4 py-2.5 text-right font-medium">
                Restock
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-line">
            {items.map((row) => {
              const level = stockLevel(row);
              return (
                <tr key={row.id}>
                  <th scope="row" className="px-4 py-2 font-normal">
                    <div className="flex items-center gap-3">
                      <BookCover
                        title={row.title}
                        authorNames={row.authorNames}
                        coverId={row.coverId}
                        imageUrl={row.coverUrl}
                        genreSlug={row.genre.slug}
                        sizes="32px"
                        coverSize="M"
                        className="w-8 shrink-0"
                      />
                      <div className="grid min-w-0 gap-0.5">
                        <Link
                          href={routes.admin.book(row.id)}
                          className="truncate font-medium text-ink underline-offset-4 hover:underline"
                        >
                          {row.title}
                        </Link>
                        <span className="truncate font-mono text-xs text-ink-muted">
                          {row.isbn}
                        </span>
                      </div>
                    </div>
                  </th>
                  <td className="px-4 py-2 text-right">
                    <span className="inline-flex items-center gap-2">
                      <Badge variant={level.tone}>{level.label}</Badge>
                      <span className="w-10 text-base font-medium tabular-nums">{row.stock}</span>
                    </span>
                  </td>
                  <td className="px-4 py-2 text-right text-ink-muted tabular-nums">
                    {row.reserved || "–"}
                  </td>
                  <td className="px-4 py-2">
                    {/* key: reset the field when the saved value changes */}
                    <ThresholdCell key={row.lowStockThreshold} row={row} query={query} />
                  </td>
                  <td className="px-4 py-2">
                    <RestockCell row={row} query={query} />
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      <Pagination
        page={pageInfo.page}
        totalPages={pageInfo.totalPages}
        hrefForPage={(p) => href({ page: p })}
        className="justify-self-center"
      />
    </div>
  );
}

/** Stock per book, lowest first: inline restock and alert thresholds. */
export function AdminInventory() {
  const { query, go } = useInventoryUrl();
  return (
    <div className="grid gap-6">
      <Checkbox
        label="Low stock only"
        description="Books at or below their alert threshold, including sold-out ones."
        checked={query.lowStockOnly === "true"}
        onChange={(e) => go({ low: e.target.checked })}
      />
      <InventoryTable />
    </div>
  );
}
