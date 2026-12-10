import { Module } from "@nestjs/common";

import { AuthModule } from "../auth/auth.module.js";
import { AccountController } from "./account.controller.js";
import { AccountService } from "./account.service.js";
import { AccountDeletionService } from "./account-deletion.service.js";
import { SavedAddressesController } from "./addresses/saved-addresses.controller.js";
import { SavedAddressesService } from "./addresses/saved-addresses.service.js";
import { BookshelfModule } from "./bookshelf/bookshelf.module.js";
import { DismissalsController } from "./dismissals.controller.js";
import { DismissalsService } from "./dismissals.service.js";
import { InterestsController } from "./interests.controller.js";
import { InterestsService } from "./interests.service.js";
import { PersonalizationController } from "./personalization.controller.js";
import { PersonalizationService } from "./personalization.service.js";
import { RecentlyViewedController } from "./recently-viewed.controller.js";
import { RecentlyViewedService } from "./recently-viewed.service.js";
import { WishlistModule } from "./wishlist/wishlist.module.js";

@Module({
  imports: [AuthModule, WishlistModule, BookshelfModule],
  controllers: [
    AccountController,
    InterestsController,
    RecentlyViewedController,
    DismissalsController,
    PersonalizationController,
    SavedAddressesController,
  ],
  providers: [
    AccountService,
    AccountDeletionService,
    InterestsService,
    RecentlyViewedService,
    DismissalsService,
    PersonalizationService,
    SavedAddressesService,
  ],
  exports: [WishlistModule],
})
export class UsersModule {}
