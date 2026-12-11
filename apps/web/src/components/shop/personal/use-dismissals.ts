"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { useUser } from "@/components/providers/auth/use-user";
import { endpoint } from "@/lib/api/endpoint";
import { addDismissed } from "@/lib/dismissed/add-dismissed";
import { clearDismissed } from "@/lib/dismissed/clear-dismissed";
import { readDismissed } from "@/lib/dismissed/read-dismissed";
import { removeDismissed } from "@/lib/dismissed/remove-dismissed";
import { personalKeys } from "@/lib/query-keys/account-keys";

/**
 * Marks the shelves stale without refetching, so the card's inline "Hidden · Undo" stays
 * put.
 */
export function useDismissals() {
  const { user } = useUser();
  const userId = user?.id ?? null;
  const queryClient = useQueryClient();
  const markStale = () =>
    void queryClient.invalidateQueries({
      queryKey: [...personalKeys.all, "shelves"],
      refetchType: "none",
    });
  const markCount = () =>
    void queryClient.invalidateQueries({ queryKey: personalKeys.dismissals(userId ?? "") });

  const count = useQuery({
    queryKey: personalKeys.dismissals(userId ?? ""),
    queryFn: ({ signal }) => endpoint("account.dismissals", { signal }),
    enabled: userId !== null,
  });
  const dismiss = useMutation({
    mutationFn: async (productId: string) => {
      if (userId) await endpoint("account.dismiss", { body: { productId } });
      else addDismissed(productId);
    },
    onSuccess: () => {
      markStale();
      markCount();
    },
  });
  const undo = useMutation({
    mutationFn: async (productId: string) => {
      if (userId) await endpoint("account.undismiss", { params: { productId } });
      else removeDismissed(productId);
    },
    onSuccess: () => {
      markStale();
      markCount();
    },
  });
  const clear = useMutation({
    mutationFn: async () => {
      if (userId) await endpoint("account.clearDismissals");
      else clearDismissed();
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: personalKeys.all });
    },
  });

  return {
    /** Sent as `?hidden=` for a guest; [] when signed in (the API reads the account's). */
    browserHidden: () => (userId ? [] : readDismissed()),
    count: userId ? (count.data?.count ?? null) : readDismissed().length,
    dismiss,
    undo,
    clear,
  };
}
