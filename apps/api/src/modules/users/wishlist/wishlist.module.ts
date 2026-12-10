import { Module } from "@nestjs/common";

import { GiftClaimsService } from "./gift-claims.service.js";
import { SharedWishlistController } from "./shared-wishlist.controller.js";
import { SharedWishlists } from "./shared-wishlist.service.js";
import { WishlistController } from "./wishlist.controller.js";
import { WishlistService } from "./wishlist.service.js";
import { WishlistAccess } from "./wishlist-access.service.js";
import { WishlistBaseline } from "./wishlist-baseline.service.js";
import { WishlistCollapse } from "./wishlist-collapse.service.js";
import { WishlistEntryWriter } from "./wishlist-entry-writer.service.js";
import { WishlistItems } from "./wishlist-items.service.js";
import { WishlistLists } from "./wishlist-lists.service.js";
import { WishlistsController } from "./wishlists.controller.js";

/** Part of the users domain: wishlists, their share links and buyers' "bought" marks. */
@Module({
  controllers: [WishlistController, WishlistsController, SharedWishlistController],
  providers: [
    WishlistService,
    WishlistLists,
    WishlistItems,
    WishlistEntryWriter,
    WishlistAccess,
    WishlistBaseline,
    WishlistCollapse,
    SharedWishlists,
    GiftClaimsService,
  ],
  exports: [WishlistService],
})
export class WishlistModule {}
