import { supportContact } from "./support/contact";
import { supportSharedWishlist } from "./support/shared-wishlist";
import { supportTheGiftStudio } from "./support/the-gift-studio";
import { supportTracking } from "./support/tracking";

/** Contact, tracking, gift cards, shared wishlists, prices and the demo page. */
export const support = {
  ...supportContact,
  ...supportTracking,
  ...supportTheGiftStudio,
  ...supportSharedWishlist,
};
