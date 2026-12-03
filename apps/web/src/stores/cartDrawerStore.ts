import { create } from "zustand";

/**
 * Whether the header's cart drawer is open. Shared so a "View cart" action anywhere on
 * the page opens the same drawer the bag icon does.
 */
export const useCartDrawer = create<{ open: boolean; setOpen: (open: boolean) => void }>()(
  (set) => ({
    open: false,
    setOpen: (open) => set({ open }),
  }),
);
