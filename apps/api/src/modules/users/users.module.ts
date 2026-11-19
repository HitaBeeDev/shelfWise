import { Module } from "@nestjs/common";

import { AuthModule } from "../auth/auth.module.js";
import { AccountController } from "./account.controller.js";
import { AccountService } from "./account.service.js";
import { InterestsController } from "./interests.controller.js";
import { InterestsService } from "./interests.service.js";

/**
 * The signed-in user's own account: profile, password change, account deletion. Users are created by auth.
 *
 * The genres a reader picked as interests (Settings → Your interests, CHECKLIST 25.2),
 * which feed the homepage's "Picked for you" (ProductsModule's PersonalShelvesService).
 *
 * Contract routes: account.*.
 */
@Module({
  imports: [AuthModule],
  controllers: [AccountController, InterestsController],
  providers: [AccountService, InterestsService],
})
export class UsersModule {}
