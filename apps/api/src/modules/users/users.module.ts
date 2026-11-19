import { Module } from "@nestjs/common";

import { AuthModule } from "../auth/auth.module.js";
import { AccountController } from "./account.controller.js";
import { AccountService } from "./account.service.js";
import { InterestsController } from "./interests.controller.js";
import { InterestsService } from "./interests.service.js";
import { RecentlyViewedController } from "./recently-viewed.controller.js";
import { RecentlyViewedService } from "./recently-viewed.service.js";

/**
 * The signed-in user's own account: profile, password change, account deletion. Users are created by auth.
 *
 * The genres a reader picked as interests (Settings → Your interests, CHECKLIST 25.2),
 * which feed the homepage's "Picked for you" (ProductsModule's PersonalShelvesService).
 *
 * Recently viewed books (opt-in "Remember books I look at", CHECKLIST 25.2), so the
 * list follows a signed-in reader across devices.
 *
 * Contract routes: account.*.
 */
@Module({
  imports: [AuthModule],
  controllers: [AccountController, InterestsController, RecentlyViewedController],
  providers: [AccountService, InterestsService, RecentlyViewedService],
})
export class UsersModule {}
