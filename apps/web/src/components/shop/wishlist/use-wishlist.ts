"use client";

import type { ProductSummary, Wishlist } from "@shelfwise/shared";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { useUser } from "@/components/providers/AuthProvider";
import { useToast } from "@/components/ui/Toast";
import { endpoint } from "@/lib/api";
import { ApiError } from "@/lib/api-error";
import { wishlistKeys } from "@/lib/query-keys";

/**
 * ★ The account's wishlist (CHECKLIST 25.6, core), shared by every heart on the page:
 * one query, so a results page with 24 cards asks once. Toggling is optimistic (the heart
 * fills at once) and rolls back with a toast if the API says no (list full, book gone).
 * Signed-out readers have no list: `signedIn` false, and the heart sends them to sign in.
 */
export function useWishlist() {
  const { user } = useUser();
  const userId = user?.id ?? null;
  const key = wishlistKeys.mine(userId ?? "");
  const queryClient = useQueryClient();
  const toast = useToast();

  const list = useQuery({
    queryKey: key,
    queryFn: ({ signal }) => endpoint("account.wishlist", { signal }),
    enabled: userId !== null,
    staleTime: 60_000,
  });

  const toggle = useMutation({
    mutationFn: async ({ book, on }: { book: ProductSummary; on: boolean }) => {
      if (on) await endpoint("account.wishlistAdd", { body: { productId: book.id } });
      else await endpoint("account.wishlistRemove", { params: { productId: book.id } });
    },
    onMutate: async ({ book, on }) => {
      await queryClient.cancelQueries({ queryKey: key });
      const before = queryClient.getQueryData<Wishlist>(key);
      queryClient.setQueryData<Wishlist>(key, (current) => {
        const items = (current?.items ?? []).filter((item) => item.book.id !== book.id);
        return {
          items: on ? [{ addedAt: new Date().toISOString(), book }, ...items] : items,
        };
      });
      return { before };
    },
    onError: (error, { on }, context) => {
      queryClient.setQueryData(key, context?.before);
      toast({
        title: on ? "Couldn't add it to your wishlist" : "Couldn't remove it from your wishlist",
        description: error instanceof ApiError ? error.message : undefined,
        variant: "error",
      });
    },
    onSettled: () => void queryClient.invalidateQueries({ queryKey: key }),
  });

  const ids = new Set((list.data?.items ?? []).map((item) => item.book.id));
  return {
    signedIn: userId !== null,
    list,
    has: (productId: string) => ids.has(productId),
    toggle: (book: ProductSummary) => toggle.mutate({ book, on: !ids.has(book.id) }),
  };
}
