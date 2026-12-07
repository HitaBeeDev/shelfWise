"use client";

import {
  type Cart,
  type GiftOptions,
  MAX_CART_LINE_QUANTITY,
  type ProductSummary,
} from "@shelfwise/shared";
import { useIsMutating, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect } from "react";

import { useUser } from "@/components/providers/AuthProvider";
import { useToast } from "@/components/ui/Toast";
import { useLocalizeMessage, useT } from "@/i18n/client";
import { endpoint } from "@/lib/api";
import { ApiError } from "@/lib/api-error";
import { cartKeys } from "@/lib/query-keys";
import { splitAlreadyInCart, useCartStore } from "@/stores/cartStore";

/**
 * Cart mutations share one scope, so TanStack runs them one after another, in click order:
 * two fast "+" clicks can never reach the server out of order.
 */
const CART_SCOPE = { id: "cart" };
const CART_MUTATION_KEY = ["cart", "mutation"] as const;

/**
 * The server cart (guest or signed-in): TanStack Query's copy is always the server's
 * answer, never optimistic. The UI reads the Zustand store instead (`useCartView`).
 */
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

/**
 * ★ Reconciliation, mounted once (Providers): when no cart request is in flight, the store
 * becomes exactly the server's cart. This also undoes failed optimistic changes, because
 * a failure refetches the cart and the next sync writes the truth back.
 */
export function useCartSync() {
  const { data } = useCart();
  const { status } = useUser();
  const inFlight = useIsMutating({ mutationKey: CART_MUTATION_KEY });

  // Restore a guest's stored cart after mount (skipHydration: see cartStore).
  useEffect(() => {
    void useCartStore.persist.rehydrate();
  }, []);

  useEffect(() => {
    if (!data || inFlight > 0 || status === "loading") return;
    useCartStore.getState().syncFromServer(data, status === "authenticated" ? "user" : "guest");
  }, [data, inFlight, status]);
}

/** What the UI renders: the store's cart, plus the query's loading and error state. */
export function useCartView() {
  const query = useCart();
  const cart = useCartStore((s) => s.cart);
  return {
    cart,
    isPending: cart === null && query.isPending,
    isError: cart === null && query.isError,
    error: query.error,
    refetch: query.refetch,
  };
}

type QueryClientLike = ReturnType<typeof useQueryClient>;

/** The server's line id for a product (optimistic lines don't have one yet). */
function serverItemId(queryClient: QueryClientLike, productId: string): string {
  const cart = queryClient.getQueryData<Cart>(cartKeys.all);
  // In the cart or saved for later: the same line id either way.
  const id = [...(cart?.items ?? []), ...(cart?.saved ?? [])].find(
    (i) => i.product.id === productId,
  )?.id;
  if (!id) {
    throw new ApiError({
      statusCode: 404,
      error: "Not Found",
      message: "That book is no longer in your cart.",
    });
  }
  return id;
}

export type CartActions = ReturnType<typeof useCreateCartActions>;

/**
 * ★ Cart actions. Each one changes the store first (instant UI), then queues the request.
 * Requests read the store when they run, so a burst of clicks sends the final quantity.
 *
 * Created once in <CartProvider>, not per component: a removed cart line unmounts at once,
 * and TanStack skips `mutate()` callbacks of unmounted components (the Undo toast would
 * vanish). Components get these through `useCartActions()`.
 */
export function useCreateCartActions() {
  const queryClient = useQueryClient();
  const toast = useToast();
  const store = useCartStore;
  const t = useT();
  const localize = useLocalizeMessage();
  const copies = (n: number) =>
    t(n === 1 ? "common.copies.one" : "common.copies.other", { count: n });
  const errorText = (error: unknown) =>
    error instanceof ApiError ? localize(error.message) : t("cartToast.undone");

  const onSuccess = (cart: Cart) => queryClient.setQueryData(cartKeys.all, cart);
  const onError = (title: string) => (error: unknown) => {
    toast({ title, description: errorText(error), variant: "error" });
    // Refetch the truth; useCartSync writes it into the store once the queue is empty.
    void queryClient.invalidateQueries({ queryKey: cartKeys.all });
  };

  const addMutation = useMutation({
    mutationKey: CART_MUTATION_KEY,
    scope: CART_SCOPE,
    mutationFn: ({
      product,
      quantity,
      gift,
    }: {
      product: ProductSummary;
      quantity: number;
      gift?: GiftOptions | null;
    }) =>
      endpoint("cart.addItem", {
        body: { productId: product.id, quantity, ...(gift === undefined ? {} : { gift }) },
      }),
    onSuccess,
    onError: onError(t("cartToast.couldntAdd")),
  });

  const updateMutation = useMutation({
    mutationKey: CART_MUTATION_KEY,
    scope: CART_SCOPE,
    mutationFn: ({ productId }: { productId: string }) =>
      endpoint("cart.updateItem", {
        params: { itemId: serverItemId(queryClient, productId) },
        body: { quantity: store.getState().quantityOf(productId) ?? 1 },
      }),
    onSuccess,
    onError: onError(t("cartToast.couldntUpdate")),
  });

  const giftMutation = useMutation({
    mutationKey: CART_MUTATION_KEY,
    scope: CART_SCOPE,
    mutationFn: ({ productId, gift }: { productId: string; gift: GiftOptions | null }) =>
      endpoint("cart.updateItem", {
        params: { itemId: serverItemId(queryClient, productId) },
        body: { gift },
      }),
    onSuccess,
    onError: onError(t("cartToast.couldntGift")),
  });

  const savedMutation = useMutation({
    mutationKey: CART_MUTATION_KEY,
    scope: CART_SCOPE,
    mutationFn: ({ productId, saved }: { productId: string; saved: boolean }) =>
      endpoint("cart.updateItem", {
        params: { itemId: serverItemId(queryClient, productId) },
        body: { savedForLater: saved },
      }),
    onSuccess,
    onError: onError(t("cartToast.couldntMove")),
  });

  const wishlistMutation = useMutation({
    mutationKey: CART_MUTATION_KEY,
    scope: CART_SCOPE,
    mutationFn: ({ productId }: { productId: string }) =>
      endpoint("cart.moveToWishlist", { params: { itemId: serverItemId(queryClient, productId) } }),
    onSuccess: (cart: Cart) => {
      onSuccess(cart);
      // The hearts and Account → Wishlist show it at once.
      void queryClient.invalidateQueries({ queryKey: ["wishlist"] });
    },
    onError: onError(t("cartToast.couldntWishlist")),
  });

  const removeMutation = useMutation({
    mutationKey: CART_MUTATION_KEY,
    scope: CART_SCOPE,
    mutationFn: ({ productId }: { productId: string }) =>
      endpoint("cart.removeItem", { params: { itemId: serverItemId(queryClient, productId) } }),
    onSuccess,
    onError: onError(t("cartToast.couldntRemove")),
  });

  /**
   * ★ Add to cart. A book already in the cart isn't added again silently (CHECKLIST 25.7):
   * without `again`, the reader gets "Already in your cart" with "Add another" instead.
   * The book page asks for `again` itself, after showing what's in the cart. Returns
   * whether anything was added.
   */
  const add = (
    product: ProductSummary,
    quantity = 1,
    gift?: GiftOptions | null,
    { again = false }: { again?: boolean } = {},
  ): boolean => {
    const inCart = store.getState().quantityOf(product.id);
    if (inCart !== undefined) {
      const cap = Math.min(product.stock, MAX_CART_LINE_QUANTITY);
      if (inCart >= cap) {
        toast({
          title: t("cartToast.already"),
          description: t("cartToast.allWeCan", { title: product.title, copies: copies(inCart) }),
        });
        return false;
      }
      if (!again) {
        toast({
          title: t("cartToast.already"),
          description: `${product.title} · ${copies(inCart)}`,
          action: {
            label: t("cartToast.addAnother"),
            onClick: () => void add(product, quantity, gift, { again: true }),
          },
        });
        return false;
      }
    }
    store.getState().add(product, quantity, gift);
    addMutation.mutate(
      { product, quantity, gift },
      {
        onSuccess: () =>
          toast({
            title:
              inCart !== undefined
                ? t("cartToast.now", { copies: copies(inCart + quantity) })
                : gift
                  ? t("cartToast.addedGift")
                  : t("cartToast.added"),
            description: product.title,
            variant: "success",
          }),
      },
    );
    return true;
  };

  return {
    add,
    /**
     * Several books, one of each, with one toast at the end ("Buy all volumes", CHECKLIST
     * 25.5; "Add all" on wishlists). Books already in the cart are left out and named in
     * the toast (no silent second copy, CHECKLIST 25.7). The requests run in order (one
     * mutation scope), so the last one succeeding means they all went through; a failure
     * has its own toast.
     */
    addMany: (products: readonly ProductSummary[]): Promise<{ added: number; failed: number }> => {
      const { toAdd, already } = splitAlreadyInCart(store.getState().cart, products);
      const skipped =
        already.length === 0
          ? undefined
          : already.length === 1
            ? t("cartToast.wasAlready", { title: already[0]!.title })
            : t("cartToast.wereAlready", { count: already.length });
      if (toAdd.length === 0) {
        toast({ title: t("cartToast.already"), description: skipped });
        return Promise.resolve({ added: 0, failed: 0 });
      }
      // Settles once every request has answered: how many the API took, how many it
      // refused (each refusal rolls back and has its own toast). Callers may ignore it.
      return new Promise((resolve) => {
        let added = 0;
        let failed = 0;
        const settle = () => {
          if (added + failed === toAdd.length) resolve({ added, failed });
        };
        toAdd.forEach((product, i) => {
          store.getState().add(product, 1);
          const last = i === toAdd.length - 1;
          addMutation.mutate(
            { product, quantity: 1, gift: undefined },
            {
              onSuccess: () => {
                added += 1;
                if (last && failed === 0) {
                  toast({
                    title: t(
                      toAdd.length === 1 ? "cartToast.addedMany.one" : "cartToast.addedMany.other",
                      { count: toAdd.length },
                    ),
                    description: skipped,
                    variant: "success",
                  });
                }
                settle();
              },
              onError: () => {
                failed += 1;
                settle();
              },
            },
          );
        });
      });
    },
    setGift: (productId: string, gift: GiftOptions | null) => {
      store.getState().setGift(productId, gift);
      giftMutation.mutate({ productId, gift });
    },
    changeQuantity: (productId: string, delta: number) => {
      store.getState().changeQuantity(productId, delta);
      updateMutation.mutate({ productId });
    },
    remove: (product: ProductSummary, quantity: number, gift: GiftOptions | null = null) => {
      store.getState().remove(product.id);
      removeMutation.mutate(
        { productId: product.id },
        {
          onSuccess: () =>
            toast({
              title: t("cartToast.removed"),
              description: product.title,
              action: {
                label: t("common.undo"),
                onClick: () => {
                  // Undo brings the gift options back too.
                  store.getState().add(product, quantity, gift);
                  addMutation.mutate({ product, quantity, gift });
                },
              },
            }),
        },
      );
    },
    /** ★ Save for later (CHECKLIST 25.7): out of the cart and its total, kept below it. */
    saveForLater: (product: ProductSummary) => {
      store.getState().saveForLater(product.id);
      savedMutation.mutate(
        { productId: product.id, saved: true },
        {
          onSuccess: () =>
            toast({
              title: t("cartToast.saved"),
              description: product.title,
              action: {
                label: t("common.undo"),
                onClick: () => {
                  store.getState().restoreSaved(product.id);
                  savedMutation.mutate({ productId: product.id, saved: false });
                },
              },
            }),
        },
      );
    },
    /** Back into the cart from "Saved for later". */
    moveToCart: (product: ProductSummary) => {
      store.getState().restoreSaved(product.id);
      savedMutation.mutate(
        { productId: product.id, saved: false },
        {
          onSuccess: () =>
            toast({ title: t("cartToast.moved"), description: product.title, variant: "success" }),
        },
      );
    },
    /** Signed-in only (the caller sends guests to sign in): from the cart or saved list. */
    moveToWishlist: (product: ProductSummary) => {
      store.getState().remove(product.id);
      store.getState().removeSaved(product.id);
      wishlistMutation.mutate(
        { productId: product.id },
        {
          onSuccess: () =>
            toast({
              title: t("cartToast.movedWishlist"),
              description: product.title,
              variant: "success",
            }),
        },
      );
    },
    /** Take a saved book off the list. */
    removeSaved: (product: ProductSummary) => {
      store.getState().removeSaved(product.id);
      removeMutation.mutate(
        { productId: product.id },
        {
          onSuccess: () =>
            toast({ title: t("cartToast.removedShort"), description: product.title }),
        },
      );
    },
    isAdding: addMutation.isPending,
  };
}
