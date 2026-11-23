import type { Cart, CartItem, GiftOptions, ProductSummary, SavedCartItem } from "@shelfwise/shared";
import { cartSchema, MAX_CART_LINE_QUANTITY } from "@shelfwise/shared";
import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";

import { STORAGE_KEYS } from "@/lib/storage-keys";

/**
 * ★ The cart as the UI shows it. Clicks change it at once (optimistic); TanStack Query
 * holds the server's cart and replaces this one whenever no cart request is in flight
 * (see `useCartSync`). So the server always wins in the end, and a failed request needs
 * no hand-written rollback: the next sync puts the truth back.
 *
 * Lines are addressed by product id: a line added optimistically has no server id yet.
 */

/* ── Pure helpers (exported for tests) ─────────────────────────────────── */

function withTotals(cart: Cart, items: CartItem[]): Cart {
  const live = items.filter((i) => i.notice !== "OUT_OF_STOCK");
  return {
    ...cart,
    items,
    itemCount: live.reduce((n, i) => n + i.quantity, 0),
    subtotalCents: live.reduce((sum, i) => sum + i.lineTotalCents, 0),
  };
}

const capFor = (item: CartItem) => Math.min(item.product.stock, MAX_CART_LINE_QUANTITY);

export function changeQuantity(cart: Cart, productId: string, delta: number): Cart {
  return withTotals(
    cart,
    cart.items.map((i) => {
      if (i.product.id !== productId) return i;
      const quantity = Math.min(capFor(i), Math.max(1, i.quantity + delta));
      return { ...i, quantity, lineTotalCents: i.unitPriceCents * quantity };
    }),
  );
}

export function removeProduct(cart: Cart, productId: string): Cart {
  return withTotals(
    cart,
    cart.items.filter((i) => i.product.id !== productId),
  );
}

/** A line's gift options (null: not a gift). The message is shown as typed until the server trims it. */
export function setGift(cart: Cart, productId: string, gift: GiftOptions | null): Cart {
  return {
    ...cart,
    items: cart.items.map((i) => (i.product.id === productId ? { ...i, gift } : i)),
  };
}

/**
 * Adds to an existing line or appends a temporary one (the server gives it a real id).
 * `gift` undefined keeps an existing line's gift options, like the API.
 */
export function addProduct(
  cart: Cart,
  product: ProductSummary,
  quantity: number,
  gift?: GiftOptions | null,
): Cart {
  // A book saved for later comes back as a new line with the quantity asked (like the API).
  if (cart.saved.some((i) => i.product.id === product.id)) cart = removeSaved(cart, product.id);
  const existing = cart.items.find((i) => i.product.id === product.id);
  if (existing) {
    const added = changeQuantity(cart, product.id, quantity);
    return gift === undefined ? added : setGift(added, product.id, gift);
  }
  const capped = Math.min(quantity, product.stock, MAX_CART_LINE_QUANTITY);
  if (capped < 1) return cart;
  return withTotals(cart, [
    ...cart.items,
    {
      id: `pending-${product.id}`,
      product,
      quantity: capped,
      unitPriceCents: product.priceCents,
      lineTotalCents: product.priceCents * capped,
      notice: null,
      previousUnitPriceCents: null,
      gift: gift ?? null,
    },
  ]);
}

/**
 * ★ No silent second copy (CHECKLIST 25.7): for "add all" buttons, the books already in
 * the cart (left out, the reader is told) and the ones to add. Saved-for-later books count
 * as not in the cart: adding them moves them back.
 */
export function splitAlreadyInCart<T extends { id: string }>(
  cart: Cart | null,
  products: readonly T[],
): { toAdd: T[]; already: T[] } {
  const inCart = new Set(cart?.items.map((i) => i.product.id) ?? []);
  return {
    toAdd: products.filter((p) => !inCart.has(p.id)),
    already: products.filter((p) => inCart.has(p.id)),
  };
}

/** ★ "Save for later" (CHECKLIST 25.7): the line leaves the cart (and its totals) for the saved list. */
export function saveForLater(cart: Cart, productId: string, now = new Date()): Cart {
  const item = cart.items.find((i) => i.product.id === productId);
  if (!item) return cart;
  const saved: SavedCartItem = {
    id: item.id,
    product: item.product,
    quantity: item.quantity,
    unitPriceCents: item.unitPriceCents,
    available: item.notice !== "OUT_OF_STOCK",
    previousUnitPriceCents: null,
    savedAt: now.toISOString(),
    gift: item.gift,
  };
  return {
    ...withTotals(
      cart,
      cart.items.filter((i) => i !== item),
    ),
    saved: [saved, ...cart.saved.filter((i) => i.product.id !== productId)],
  };
}

/** Back from the saved list into the cart, at most the stock left. Sold out: unchanged. */
export function restoreSaved(cart: Cart, productId: string): Cart {
  const item = cart.saved.find((i) => i.product.id === productId);
  if (!item?.available) return cart;
  const quantity = Math.min(item.quantity, item.product.stock, MAX_CART_LINE_QUANTITY);
  const line: CartItem = {
    id: item.id,
    product: item.product,
    quantity,
    unitPriceCents: item.unitPriceCents,
    lineTotalCents: item.unitPriceCents * quantity,
    notice: null,
    previousUnitPriceCents: null,
    gift: item.gift,
  };
  return {
    ...withTotals(cart, [...cart.items, line]),
    saved: cart.saved.filter((i) => i !== item),
  };
}

export function removeSaved(cart: Cart, productId: string): Cart {
  return { ...cart, saved: cart.saved.filter((i) => i.product.id !== productId) };
}

/* ── Store ─────────────────────────────────────────────────────────────── */

/** Whose cart the store holds: only a guest's is kept in localStorage. */
export type CartOwner = "guest" | "user";

interface CartState {
  /** null until the server cart (or the stored guest copy) has loaded. */
  cart: Cart | null;
  owner: CartOwner | null;
  /** Replace with the server's cart (reconciliation). */
  syncFromServer: (cart: Cart, owner: CartOwner) => void;
  add: (product: ProductSummary, quantity: number, gift?: GiftOptions | null) => void;
  setGift: (productId: string, gift: GiftOptions | null) => void;
  changeQuantity: (productId: string, delta: number) => void;
  remove: (productId: string) => void;
  saveForLater: (productId: string) => void;
  restoreSaved: (productId: string) => void;
  removeSaved: (productId: string) => void;
  /** Current quantity of a product's line, as the user sees it. */
  quantityOf: (productId: string) => number | undefined;
}

/** Bump when the stored shape changes; older copies are dropped, never migrated. */
export const CART_STORAGE_VERSION = 2; // 2: lines have gift options
export const CART_STORAGE_KEY = STORAGE_KEYS.cart;

export const useCartStore = create<CartState>()(
  persist(
    (set, get) => ({
      cart: null,
      owner: null,
      syncFromServer: (cart, owner) => set({ cart, owner }),
      add: (product, quantity, gift) => {
        const { cart } = get();
        if (cart) set({ cart: addProduct(cart, product, quantity, gift) });
      },
      setGift: (productId, gift) => {
        const { cart } = get();
        if (cart) set({ cart: setGift(cart, productId, gift) });
      },
      changeQuantity: (productId, delta) => {
        const { cart } = get();
        if (cart) set({ cart: changeQuantity(cart, productId, delta) });
      },
      remove: (productId) => {
        const { cart } = get();
        if (cart) set({ cart: removeProduct(cart, productId) });
      },
      saveForLater: (productId) => {
        const { cart } = get();
        if (cart) set({ cart: saveForLater(cart, productId) });
      },
      restoreSaved: (productId) => {
        const { cart } = get();
        if (cart) set({ cart: restoreSaved(cart, productId) });
      },
      removeSaved: (productId) => {
        const { cart } = get();
        if (cart) set({ cart: removeSaved(cart, productId) });
      },
      quantityOf: (productId) =>
        get().cart?.items.find((i) => i.product.id === productId)?.quantity,
    }),
    {
      name: CART_STORAGE_KEY,
      version: CART_STORAGE_VERSION,
      storage: createJSONStorage(() => localStorage),
      /**
       * ★ Not rehydrated on creation: the server renders an empty cart, so the first client
       * render must too, or the badge would cause a hydration mismatch. <CartProvider> calls
       * `rehydrate()` after mount.
       */
      skipHydration: true,
      // Guests only: a signed-in cart lives on the server, not in this browser.
      partialize: (state) => ({
        cart: state.owner === "guest" ? state.cart : null,
        owner: state.owner === "guest" ? state.owner : null,
      }),
      // A copy from an older shape is dropped; the server cart replaces it on the next sync.
      migrate: () => ({ cart: null, owner: null }),
      // Never trust storage blindly: anything that isn't a valid cart is ignored.
      merge: (persisted, current) => {
        const stored = persisted as { cart?: unknown } | undefined;
        const parsed = cartSchema.safeParse(stored?.cart);
        // Only fill an empty store: never overwrite a cart the server already sent.
        if (!parsed.success || current.cart !== null) return current;
        return { ...current, cart: parsed.data, owner: "guest" };
      },
    },
  ),
);
