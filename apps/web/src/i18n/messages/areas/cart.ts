import { cartGeneral } from "./cart/general";
import { cartSummary } from "./cart/summary";
import { cartToasts } from "./cart/toasts";

/** The cart page, the drawer and the cart's toasts. */
export const cart = {
  ...cartGeneral,
  ...cartSummary,
  ...cartToasts,
};
