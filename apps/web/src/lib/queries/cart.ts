"use client";

import type { Cart } from "@shelfwise/shared";
import { type QueryClient, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { useUser } from "@/components/providers/AuthProvider";
import { useToast } from "@/components/ui/Toast";
import { endpoint } from "@/lib/api";
import { ApiError } from "@/lib/api-error";
import { cartKeys } from "@/lib/query-keys";

/**
 * Cart mutations share one scope, so TanStack runs them one after another, in click order.
 * Without it, two fast "+" clicks could reach the server out of order.
 */
const CART_SCOPE = { id: "cart" };
const CART_MUTATION_KEY = ["cart", "mutation"] as const;

/** The server cart (guest or signed-in). Prices are recomputed by the server on every read. */
export function useCart() {
  const { status } = useUser();
  return useQuery({
    queryKey: cartKeys.all,
    queryFn: ({ signal }) => endpoint("cart.get", { signal }),
    staleTime: 30_000,
    // Wait for the silent refresh: asking before it finishes would fetch (and create) an
    // empty guest cart for a signed-in user.
    enabled: status !== "loading",
  });
}

/* ── Optimistic helpers (display only; the server's next answer replaces them) ── */

function withTotals(cart: Cart, items: Cart["items"]): Cart {
  const live = items.filter((i) => i.notice !== "OUT_OF_STOCK");
  return {
    ...cart,
    items,
    itemCount: live.reduce((n, i) => n + i.quantity, 0),
    subtotalCents: live.reduce((sum, i) => sum + i.lineTotalCents, 0),
  };
}

export function setLineQuantity(cart: Cart, itemId: string, quantity: number): Cart {
  return withTotals(
    cart,
    cart.items.map((i) =>
      i.id === itemId ? { ...i, quantity, lineTotalCents: i.unitPriceCents * quantity } : i,
    ),
  );
}

export function removeLine(cart: Cart, itemId: string): Cart {
  return withTotals(
    cart,
    cart.items.filter((i) => i.id !== itemId),
  );
}

/**
 * Apply the server's cart only when no other cart change is still queued; otherwise an
 * older answer would briefly overwrite the newer optimistic state (a visible flicker).
 */
function settle(queryClient: QueryClient, cart: Cart) {
  if (queryClient.isMutating({ mutationKey: CART_MUTATION_KEY }) <= 1) {
    queryClient.setQueryData(cartKeys.all, cart);
  }
}

function errorText(error: unknown) {
  return error instanceof ApiError ? error.message : "Your change was undone.";
}

/* ── Mutations ─────────────────────────────────────────────────────────── */

/** Add a book; the server caps the quantity by stock and never takes a price. */
export function useAddToCart() {
  const queryClient = useQueryClient();
  const toast = useToast();
  return useMutation({
    mutationKey: CART_MUTATION_KEY,
    scope: CART_SCOPE,
    mutationFn: (input: { productId: string; title: string; quantity?: number }) =>
      endpoint("cart.addItem", {
        body: { productId: input.productId, quantity: input.quantity ?? 1 },
      }),
    onSuccess: (cart, input) => {
      settle(queryClient, cart);
      toast({ title: "Added to cart", description: input.title, variant: "success" });
    },
    onError: (error) => {
      toast({ title: "Couldn't add to cart", description: errorText(error), variant: "error" });
    },
  });
}

type Snapshot = { previous: Cart | undefined };

/**
 * ★ Optimistic quantity change by a delta (+1 / −1), not an absolute number: fast clicks
 * read the same stale quantity before React re-renders, so "set to 2" three times would
 * lose two clicks. Cart mutations run one at a time (shared scope), so each one starts
 * from the previous one's optimistic cache, and the request sends that cache's value.
 * Rolls back and shows a toast if the server refuses.
 */
export function useUpdateCartItem() {
  const queryClient = useQueryClient();
  const toast = useToast();
  const quantityInCache = (itemId: string) =>
    queryClient.getQueryData<Cart>(cartKeys.all)?.items.find((i) => i.id === itemId)?.quantity;

  return useMutation<Cart, unknown, { itemId: string; delta: number; max: number }, Snapshot>({
    mutationKey: CART_MUTATION_KEY,
    scope: CART_SCOPE,
    onMutate: async ({ itemId, delta, max }) => {
      await queryClient.cancelQueries({ queryKey: cartKeys.all });
      const previous = queryClient.getQueryData<Cart>(cartKeys.all);
      const current = quantityInCache(itemId);
      if (previous && current !== undefined) {
        const next = Math.min(max, Math.max(1, current + delta));
        queryClient.setQueryData(cartKeys.all, setLineQuantity(previous, itemId, next));
      }
      return { previous };
    },
    // Runs after onMutate, so the cache already holds this step's quantity.
    mutationFn: ({ itemId }) =>
      endpoint("cart.updateItem", {
        params: { itemId },
        body: { quantity: quantityInCache(itemId) ?? 1 },
      }),
    onError: (error, _input, context) => {
      if (context?.previous) queryClient.setQueryData(cartKeys.all, context.previous);
      toast({
        title: "Couldn't update your cart",
        description: errorText(error),
        variant: "error",
      });
    },
    onSuccess: (cart) => settle(queryClient, cart),
  });
}

/** ★ Optimistic removal, with "Undo" in the toast (re-adds the same quantity). */
export function useRemoveCartItem() {
  const queryClient = useQueryClient();
  const toast = useToast();
  const addToCart = useAddToCart();
  return useMutation<
    Cart,
    unknown,
    { itemId: string; productId: string; title: string; quantity: number },
    Snapshot
  >({
    mutationKey: CART_MUTATION_KEY,
    scope: CART_SCOPE,
    mutationFn: ({ itemId }) => endpoint("cart.removeItem", { params: { itemId } }),
    onMutate: async ({ itemId }) => {
      await queryClient.cancelQueries({ queryKey: cartKeys.all });
      const previous = queryClient.getQueryData<Cart>(cartKeys.all);
      if (previous) queryClient.setQueryData(cartKeys.all, removeLine(previous, itemId));
      return { previous };
    },
    onError: (error, _input, context) => {
      if (context?.previous) queryClient.setQueryData(cartKeys.all, context.previous);
      toast({ title: "Couldn't remove the book", description: errorText(error), variant: "error" });
    },
    onSuccess: (cart, input) => {
      settle(queryClient, cart);
      toast({
        title: "Removed from cart",
        description: input.title,
        action: {
          label: "Undo",
          onClick: () =>
            addToCart.mutate({
              productId: input.productId,
              title: input.title,
              quantity: input.quantity,
            }),
        },
      });
    },
  });
}
