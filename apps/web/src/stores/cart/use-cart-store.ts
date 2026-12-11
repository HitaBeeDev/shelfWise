import { create } from "zustand";
import { persist } from "zustand/middleware";

import { addProduct } from "./add-product";
import { cartPersistOptions } from "./cart-persist-options";
import type { CartState } from "./cart-store.types";
import { changeQuantity } from "./change-quantity";
import { removeProduct } from "./remove-product";
import { removeSaved } from "./remove-saved";
import { restoreSaved } from "./restore-saved";
import { saveForLater } from "./save-for-later";
import { setGift } from "./set-gift";

/**
 * The cart as the UI shows it. Clicks change it at once (optimistic); TanStack Query
 * holds the server's cart and replaces this one whenever no cart request is in flight
 * (see `useCartSync`). So the server always wins in the end, and a failed request needs
 * no hand-written rollback: the next sync puts the truth back.
 *
 * Lines are addressed by product id: a line added optimistically has no server id yet.
 */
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
    cartPersistOptions,
  ),
);
