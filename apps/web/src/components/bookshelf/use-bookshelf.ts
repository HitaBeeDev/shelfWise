"use client";

import type {
  Bookshelf,
  ReadingGoalInput,
  ShelfAddInput,
  ShelfImportResult,
  ShelfImportRow,
  ShelfStatus,
  ShelfUpdateInput,
} from "@shelfwise/shared";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { useUser } from "@/components/providers/AuthProvider";
import { useToast } from "@/components/ui/Toast";
import { useLocalizeMessage, useT } from "@/i18n/client";
import { endpoint } from "@/lib/api";
import { ApiError } from "@/lib/api-error";
import { importBatches } from "@/lib/bookshelf";
import { bookshelfKeys } from "@/lib/query-keys";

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
  const t = useT();
  const localize = useLocalizeMessage();
  const errorText = (error: unknown) =>
    error instanceof ApiError ? localize(error.message) : undefined;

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
    onError: fail(t("shelfToast.addFailed")),
    onSettled: refresh,
  });
  const update = useMutation({
    mutationFn: ({ id, body }: { id: string; body: ShelfUpdateInput }) =>
      endpoint("account.bookshelfUpdate", { params: { id }, body }),
    onError: fail(t("shelfToast.saveFailed")),
    onSettled: refresh,
  });
  /**
   * A status change, the journal's signature move: optimistic (the book changes shelf
   * and the counts move at once), rolled back with a toast if the API refuses. The dates
   * the API fills in (Reading → started today, Read → finished today) and so the year's
   * challenge arrive with the refetch, from the real record.
   */
  const status = useMutation({
    mutationFn: ({ id, status }: { id: string; status: ShelfStatus | null }) =>
      endpoint("account.bookshelfUpdate", { params: { id }, body: { status } }),
    onMutate: async ({ id, status }) => {
      await queryClient.cancelQueries({ queryKey: key });
      const before = queryClient.getQueryData<Bookshelf>(key);
      queryClient.setQueryData<Bookshelf>(
        key,
        (shelf) =>
          shelf && {
            ...shelf,
            entries: shelf.entries.map((e) => (e.id === id ? { ...e, status } : e)),
          },
      );
      return { before };
    },
    onError: (error, _vars, context) => {
      if (context?.before) queryClient.setQueryData(key, context.before);
      fail(t("shelfToast.saveFailed"))(error);
    },
    onSettled: refresh,
  });
  const remove = useMutation({
    mutationFn: (id: string) => endpoint("account.bookshelfRemove", { params: { id } }),
    onError: fail(t("shelfToast.removeFailed")),
    onSettled: refresh,
  });
  const goal = useMutation({
    mutationFn: (body: ReadingGoalInput) => endpoint("account.readingGoal", { body }),
    onError: fail(t("shelfToast.goalFailed")),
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
    onError: fail(t("shelfToast.importStopped")),
    onSettled: refresh,
  });

  return { query, add, update, status, remove, goal, importRows };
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
