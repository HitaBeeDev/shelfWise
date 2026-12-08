import { Module } from "@nestjs/common";

import { AuthorFollowsController, FollowingController } from "./author-follows.controller.js";
import { AuthorFollowsService } from "./author-follows.service.js";
import { AuthorsController } from "./authors.controller.js";
import { AuthorsService } from "./authors.service.js";

@Module({
  controllers: [AuthorsController, AuthorFollowsController, FollowingController],
  providers: [AuthorsService, AuthorFollowsService],
})
export class AuthorsModule {}
