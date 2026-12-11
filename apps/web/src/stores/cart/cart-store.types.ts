import type { Cart, GiftOptions, ProductSummary } from "@shelfwise/shared";

/** Whose cart the store holds: only a guest's is kept in localStorage. */
export type CartOwner = "guest" | "user";

export type PersistedCart = Pick<CartState, "cart" | "owner">;

export interface CartState {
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
