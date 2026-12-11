import { accountFollowing } from "./account/following";
import { accountGiftCardWallet } from "./account/gift-card-wallet";
import { accountNavigationAndPage } from "./account/navigation-and-page";
import { accountOrderActions } from "./account/order-actions";
import { accountOrderList } from "./account/order-list";
import { accountOverviewTheReader } from "./account/overview-the-reader";
import { accountReturnForm } from "./account/return-form";
import { accountSettings } from "./account/settings";
import { accountSettings2 } from "./account/settings-2";
import { accountTimeline } from "./account/timeline";
import { accountWishlistItems } from "./account/wishlist-items";
import { accountWishlistPageFor } from "./account/wishlist-page-for";
import { accountWishlistPageFor2 } from "./account/wishlist-page-for-2";
import { accountYourData } from "./account/your-data";
import { accountYourData2 } from "./account/your-data-2";

/** The account pages: navigation, page titles, settings. */
export const account = {
  ...accountNavigationAndPage,
  ...accountOverviewTheReader,
  ...accountSettings,
  ...accountSettings2,
  ...accountYourData,
  ...accountYourData2,
  ...accountFollowing,
  ...accountGiftCardWallet,
  ...accountOrderActions,
  ...accountOrderList,
  ...accountTimeline,
  ...accountReturnForm,
  ...accountWishlistItems,
  ...accountWishlistPageFor,
  ...accountWishlistPageFor2,
};
