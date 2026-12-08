import { Module } from "@nestjs/common";

import { AuthModule } from "../auth/auth.module.js";
import { AccountController } from "./account.controller.js";
import { AccountService } from "./account.service.js";
import { BookshelfController } from "./bookshelf.controller.js";
import { BookshelfService } from "./bookshelf.service.js";
import { DismissalsController } from "./dismissals.controller.js";
import { DismissalsService } from "./dismissals.service.js";
import { GiftClaimsService } from "./gift-claims.service.js";
import { InterestsController } from "./interests.controller.js";
import { InterestsService } from "./interests.service.js";
import { PersonalizationController } from "./personalization.controller.js";
import { PersonalizationService } from "./personalization.service.js";
import { RecentlyViewedController } from "./recently-viewed.controller.js";
import { RecentlyViewedService } from "./recently-viewed.service.js";
import { SavedAddressesController } from "./saved-addresses.controller.js";
import { SavedAddressesService } from "./saved-addresses.service.js";
import {
  SharedWishlistController,
  WishlistController,
  WishlistsController,
} from "./wishlist.controller.js";
import { WishlistService } from "./wishlist.service.js";

@Module({
  imports: [AuthModule],
  controllers: [
    AccountController,
    InterestsController,
    RecentlyViewedController,
    DismissalsController,
    PersonalizationController,
    WishlistController,
    WishlistsController,
    SharedWishlistController,
    BookshelfController,
    SavedAddressesController,
  ],
  providers: [
    AccountService,
    InterestsService,
    RecentlyViewedService,
    DismissalsService,
    PersonalizationService,
    WishlistService,
    GiftClaimsService,
    BookshelfService,
    SavedAddressesService,
  ],
  exports: [WishlistService],
})
export class UsersModule {}
