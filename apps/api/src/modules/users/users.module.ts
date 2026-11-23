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

/**
 * The signed-in user's own account: profile, password change, account deletion. Users are created by auth.
 *
 * The genres a reader picked as interests (Settings → Your interests, CHECKLIST 25.2),
 * which feed the homepage's "Picked for you" (ProductsModule's PersonalShelvesService).
 *
 * Recently viewed books (opt-in "Remember books I look at", CHECKLIST 25.2), so the
 * list follows a signed-in reader across devices.
 *
 * "Not interested" on personal suggestions (DismissalsService, CHECKLIST 25.2).
 *
 * ★ Wishlists (WishlistService, CHECKLIST 25.6): a main list (the heart) and named ones,
 * notes, moving between lists, sharing by link (`wishlists.shared`, public), and gift
 * claims on shared lists, hidden from the owner (GiftClaimsService).
 *
 * ★ Bookshelf (BookshelfService, CHECKLIST 25.6): want to read / reading / read, dates,
 * progress, private ratings and notes, tags, books from elsewhere, reading goals, import.
 *
 * ★ Saved addresses (SavedAddressesService, CHECKLIST 25.7): up to 10, one default, picked at
 * checkout.
 *
 * ★ Consent to personalised suggestions (PersonalizationService): off by default; off =
 * the homepage's generic sections only.
 *
 * Contract routes: account.*, wishlists.*.
 */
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
