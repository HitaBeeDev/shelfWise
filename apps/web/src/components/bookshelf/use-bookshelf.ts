"use client";

import type {
  ReadingGoalInput,
  ShelfAddInput,
  ShelfImportResult,
  ShelfImportRow,
  ShelfUpdateInput,
} from "@shelfwise/shared";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { useUser } from "@/components/providers/AuthProvider";
import { useToast } from "@/components/ui/Toast";
import { endpoint } from "@/lib/api";
import { ApiError } from "@/lib/api-error";
import { importBatches } from "@/lib/bookshelf";
import { bookshelfKeys } from "@/lib/query-keys";

const errorText = (error: unknown) => (error instanceof ApiError ? error.message : undefined);

/**
 * ★ The reader's bookshelf (CHECKLIST 25.6): one query for Account → Bookshelf, and every
 * change refetches it and the book page's box (they share a key prefix). Signed out:
 * nothing is asked. Errors come back as a toast with the API's message.
 */
export function useBookshelf() {
  const { user } = useUser();
  const userId = user?.id ?? "";
  const key = bookshelfKeys.mine(userId);
  const queryClient = useQueryClient();
  const toast = useToast();

  const query = useQuery({
    queryKey: key,
    queryFn: ({ signal }) => endpoint("account.bookshelf", { signal }),
    enabled: userId !== "",
    staleTime: 60_000,
  });
  // Returned, so a mutation stays pending until the fresh shelf is in (no flash of the old one).
  const refresh = () => queryClient.invalidateQueries({ queryKey: key });
  const fail = (title: string) => (error: unknown) =>
    toast({ title, description: errorText(error), variant: "error" });

  const add = useMutation({
    mutationFn: (body: ShelfAddInput) => endpoint("account.bookshelfAdd", { body }),
    onError: fail("Couldn't add it to your shelf"),
    onSettled: refresh,
  });
  const update = useMutation({
    mutationFn: ({ id, body }: { id: string; body: ShelfUpdateInput }) =>
      endpoint("account.bookshelfUpdate", { params: { id }, body }),
    onError: fail("Couldn't save that"),
    onSettled: refresh,
  });
  const remove = useMutation({
    mutationFn: (id: string) => endpoint("account.bookshelfRemove", { params: { id } }),
    onError: fail("Couldn't remove it"),
    onSettled: refresh,
  });
  const goal = useMutation({
    mutationFn: (body: ReadingGoalInput) => endpoint("account.readingGoal", { body }),
    onError: fail("Couldn't save your goal"),
    onSettled: refresh,
  });
  /** In batches under the API's body limit; totals added up. Safe to run again. */
  const importRows = useMutation({
    mutationFn: async ({
      rows,
      onProgress,
    }: {
      rows: ShelfImportRow[];
      onProgress?: (done: number) => void;
    }) => {
      const total: ShelfImportResult = { added: 0, merged: 0, matched: 0, skipped: 0 };
      let done = 0;
      for (const batch of importBatches(rows)) {
        const r = await endpoint("account.bookshelfImport", { body: { rows: batch } });
        total.added += r.added;
        total.merged += r.merged;
        total.matched += r.matched;
        total.skipped += r.skipped;
        done += batch.length;
        onProgress?.(done);
      }
      return total;
    },
    onError: fail("The import stopped"),
    onSettled: refresh,
  });

  return { query, add, update, remove, goal, importRows };
}

/** The book page's box: this title on my shelf, and my paid orders with it. */
export function useShelfBook(productId: string) {
  const { user } = useUser();
  const userId = user?.id ?? "";
  return useQuery({
    queryKey: bookshelfKeys.book(userId, productId),
    queryFn: ({ signal }) => endpoint("account.bookshelfBook", { params: { productId }, signal }),
    enabled: userId !== "",
    staleTime: 60_000,
  });
}
