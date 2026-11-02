import type { Cart, CartItem, ProductSummary } from "@shelfwise/shared";
import { MAX_CART_LINE_QUANTITY } from "@shelfwise/shared";
import { create } from "zustand";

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

/** Adds to an existing line or appends a temporary one (the server gives it a real id). */
export function addProduct(cart: Cart, product: ProductSummary, quantity: number): Cart {
  const existing = cart.items.find((i) => i.product.id === product.id);
  if (existing) return changeQuantity(cart, product.id, quantity);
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
    },
  ]);
}

/* ── Store ─────────────────────────────────────────────────────────────── */

interface CartState {
  /** null until the server cart has loaded once. */
  cart: Cart | null;
  /** Replace with the server's cart (reconciliation). */
  syncFromServer: (cart: Cart) => void;
  add: (product: ProductSummary, quantity: number) => void;
  changeQuantity: (productId: string, delta: number) => void;
  remove: (productId: string) => void;
  /** Current quantity of a product's line, as the user sees it. */
  quantityOf: (productId: string) => number | undefined;
}

export const useCartStore = create<CartState>()((set, get) => ({
  cart: null,
  syncFromServer: (cart) => set({ cart }),
  add: (product, quantity) => {
    const { cart } = get();
    if (cart) set({ cart: addProduct(cart, product, quantity) });
  },
  changeQuantity: (productId, delta) => {
    const { cart } = get();
    if (cart) set({ cart: changeQuantity(cart, productId, delta) });
  },
  remove: (productId) => {
    const { cart } = get();
    if (cart) set({ cart: removeProduct(cart, productId) });
  },
  quantityOf: (productId) => get().cart?.items.find((i) => i.product.id === productId)?.quantity,
}));
