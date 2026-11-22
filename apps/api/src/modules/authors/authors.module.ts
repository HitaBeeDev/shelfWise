import { Module } from "@nestjs/common";

import { AuthorFollowsController, FollowingController } from "./author-follows.controller.js";
import { AuthorFollowsService } from "./author-follows.service.js";
import { AuthorsController } from "./authors.controller.js";
import { AuthorsService } from "./authors.service.js";

/**
 * Author pages: an author and their books, and following them (CHECKLIST 25.5; the
 * new-book emails are sent by the inventory jobs, NewBookNoticesService).
 *
 * Contract routes: authors.*, account.following.
 */
@Module({
  controllers: [AuthorsController, AuthorFollowsController, FollowingController],
  providers: [AuthorsService, AuthorFollowsService],
})
export class AuthorsModule {}
