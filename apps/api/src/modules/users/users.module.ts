import { Module } from "@nestjs/common";

import { AuthModule } from "../auth/auth.module.js";
import { AccountController } from "./account.controller.js";
import { AccountService } from "./account.service.js";
import { DismissalsController } from "./dismissals.controller.js";
import { DismissalsService } from "./dismissals.service.js";
import { InterestsController } from "./interests.controller.js";
import { InterestsService } from "./interests.service.js";
import { PersonalizationController } from "./personalization.controller.js";
import { PersonalizationService } from "./personalization.service.js";
import { RecentlyViewedController } from "./recently-viewed.controller.js";
import { RecentlyViewedService } from "./recently-viewed.service.js";
import { WishlistController } from "./wishlist.controller.js";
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
 * ★ The wishlist (WishlistService, CHECKLIST 25.6): one list per account, per edition.
 *
 * ★ Consent to personalised suggestions (PersonalizationService): off by default; off =
 * the homepage's generic sections only.
 *
 * Contract routes: account.*.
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
  ],
  providers: [
    AccountService,
    InterestsService,
    RecentlyViewedService,
    DismissalsService,
    PersonalizationService,
    WishlistService,
  ],
})
export class UsersModule {}
