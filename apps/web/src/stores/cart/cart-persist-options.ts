import { cartSchema } from "@shelfwise/shared";
import { createJSONStorage, type PersistOptions } from "zustand/middleware";

import { CART_STORAGE_KEY, CART_STORAGE_VERSION } from "./cart-storage.constants";
import type { CartState, PersistedCart } from "./cart-store.types";

export const cartPersistOptions: PersistOptions<CartState, PersistedCart> = {
  name: CART_STORAGE_KEY,
  version: CART_STORAGE_VERSION,
  storage: createJSONStorage(() => localStorage),
  /**
   * Not rehydrated on creation: the server renders an empty cart, so the first client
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
};
