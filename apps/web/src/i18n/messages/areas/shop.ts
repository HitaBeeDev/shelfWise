import { shopPersonalShelves } from "./shop/personal-shelves";
import { shopToastsFromThe } from "./shop/toasts-from-the";
import { shopWishlist } from "./shop/wishlist";

/** Personal shelves, wishlists and gift options. */
export const shop = {
  ...shopPersonalShelves,
  ...shopWishlist,
  ...shopToastsFromThe,
};
