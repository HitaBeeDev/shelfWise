"use client";

import type { Cart } from "@shelfwise/shared";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { useToast } from "@/components/ui/Toast";
import { endpoint } from "@/lib/api";
import { ApiError } from "@/lib/api-error";
import { cartKeys } from "@/lib/query-keys";

/** The server cart (guest or signed-in). Prices are recomputed by the server on every read. */
export function useCart() {
  return useQuery({
    queryKey: cartKeys.all,
    queryFn: ({ signal }) => endpoint("cart.get", { signal }),
    staleTime: 30_000,
  });
}

/** Add a book; the server caps the quantity by stock and never takes a price. */
export function useAddToCart() {
  const queryClient = useQueryClient();
  const toast = useToast();
  return useMutation({
    mutationFn: (input: { productId: string; title: string; quantity?: number }) =>
      endpoint("cart.addItem", {
        body: { productId: input.productId, quantity: input.quantity ?? 1 },
      }),
    onSuccess: (cart: Cart, input) => {
      queryClient.setQueryData(cartKeys.all, cart);
      toast({ title: "Added to cart", description: input.title, variant: "success" });
    },
    onError: (error) => {
      toast({
        title: "Couldn't add to cart",
        description: error instanceof ApiError ? error.message : undefined,
        variant: "error",
      });
    },
  });
}
