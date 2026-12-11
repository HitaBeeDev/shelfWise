"use client";

import type { InventoryRow, UpdateStockInput } from "@shelfwise/shared";
import { useMutation, useQueryClient } from "@tanstack/react-query";

import { useToast } from "@/components/ui/toast/use-toast";
import { endpoint } from "@/lib/api/endpoint";
import { ApiError } from "@/lib/api-error";
import { adminKeys } from "@/lib/query-keys/admin-keys";

import { Query } from "./AdminInventory.types";
import { isSame } from "./is-same";

/** The response replaces the row in place rather than refetching, so it doesn't jump. */
export function useStockUpdate(row: InventoryRow, query: Query) {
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
