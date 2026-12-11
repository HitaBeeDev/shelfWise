"use client";

import type {
  ReadingGoalInput,
  ShelfAddInput,
  ShelfImportRow,
  ShelfUpdateInput,
} from "@shelfwise/shared";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { useUser } from "@/components/providers/auth/use-user";
import { useToast } from "@/components/ui/toast/use-toast";
import { useLocalizeMessage } from "@/i18n/client/use-localize-message";
import { useT } from "@/i18n/client/use-t";
import { endpoint } from "@/lib/api/endpoint";
import { ApiError } from "@/lib/api-error";
import { bookshelfKeys } from "@/lib/query-keys/account-keys";

import { importShelfRows } from "./import-shelf-rows";
import { useShelfStatus } from "./use-shelf-status";

/**
 * Every change refetches the book page's box too: they share a key prefix.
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
  const status = useShelfStatus(key, refresh, fail(t("shelfToast.saveFailed")));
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
  const importRows = useMutation({
    mutationFn: ({
      rows,
      onProgress,
    }: {
      rows: ShelfImportRow[];
      onProgress?: (done: number) => void;
    }) => importShelfRows(rows, onProgress),
    onError: fail(t("shelfToast.importStopped")),
    onSettled: refresh,
  });

  return { query, add, update, status, remove, goal, importRows };
}
