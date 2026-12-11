"use client";

import type { WishlistList, Wishlists } from "@shelfwise/shared";
import { useQueryClient } from "@tanstack/react-query";

import { useUser } from "@/components/providers/auth/use-user";
import { useToast } from "@/components/ui/toast/use-toast";
import { useLocalizeMessage } from "@/i18n/client/use-localize-message";
import { endpoint } from "@/lib/api/endpoint";
import { ApiError } from "@/lib/api-error";
import { wishlistKeys } from "@/lib/query-keys/account-keys";

export type RollbackContext = { before?: Wishlists } | undefined;

/** Optimistic changes to the cached lists, their rollback, and the refetch after. */
export function useWishlistCache() {
  const { user } = useUser();
  const userId = user?.id ?? null;
  const key = wishlistKeys.mine(userId ?? "");
  const queryClient = useQueryClient();
  const toast = useToast();
  const localize = useLocalizeMessage();
  const errorText = (error: unknown) =>
    error instanceof ApiError ? localize(error.message) : undefined;

  return {
    userId,
    key,
    fetch: ({ signal }: { signal: AbortSignal }) => endpoint("account.wishlists", { signal }),
    optimistic: async (change: (lists: WishlistList[]) => WishlistList[]) => {
      await queryClient.cancelQueries({ queryKey: key });
      const before = queryClient.getQueryData<Wishlists>(key);
      queryClient.setQueryData<Wishlists>(key, (current) => ({
        lists: change(current?.lists ?? []),
      }));
      return { before };
    },
    replace: (change: (lists: WishlistList[]) => WishlistList[]) =>
      queryClient.setQueryData<Wishlists>(key, (current) => ({
        lists: change(current?.lists ?? []),
      })),
    onSettled: () => void queryClient.invalidateQueries({ queryKey: key }),
    failed: (title: string, error: unknown, context?: RollbackContext) => {
      if (context) queryClient.setQueryData(key, context.before);
      toast({ title, description: errorText(error), variant: "error" });
    },
  };
}
