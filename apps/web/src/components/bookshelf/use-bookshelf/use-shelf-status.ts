"use client";

import type { Bookshelf, ShelfStatus } from "@shelfwise/shared";
import { type QueryKey, useMutation, useQueryClient } from "@tanstack/react-query";

import { endpoint } from "@/lib/api/endpoint";

/** Optimistic; the dates the API fills in arrive with the refetch. */
export function useShelfStatus(
  key: QueryKey,
  refresh: () => Promise<void>,
  onFail: (error: unknown) => void,
) {
  const queryClient = useQueryClient();
  return useMutation({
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
      onFail(error);
    },
    onSettled: refresh,
  });
}
