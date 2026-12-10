import { Controller, Delete, Get, HttpCode, HttpStatus, Param, Post, Req } from "@nestjs/common";
import type { Request } from "express";
import { ZodResponse } from "nestjs-zod";

import { signedInUser } from "../../common/request-user.js";
import { ResponseDto } from "../../common/validation.js";
import { AuthorFollowsService } from "./author-follows.service.js";

class FollowStatusResponse extends ResponseDto("authors.followStatus") {}
class FollowedAuthorsResponse extends ResponseDto("account.following") {}

@Controller("authors/:slug/follow")
export class AuthorFollowsController {
  constructor(private readonly follows: AuthorFollowsService) {}

  @Get()
  @ZodResponse({ type: FollowStatusResponse })
  status(@Req() req: Request, @Param("slug") slug: string) {
    return this.follows.status(signedInUser(req).id, slug);
  }

  @Post()
  @HttpCode(HttpStatus.NO_CONTENT)
  follow(@Req() req: Request, @Param("slug") slug: string) {
    return this.follows.follow(signedInUser(req).id, slug);
  }

  @Delete()
  @HttpCode(HttpStatus.NO_CONTENT)
  unfollow(@Req() req: Request, @Param("slug") slug: string) {
    return this.follows.unfollow(signedInUser(req).id, slug);
  }
}

@Controller("account/following")
export class FollowingController {
  constructor(private readonly follows: AuthorFollowsService) {}

  @Get()
  @ZodResponse({ type: FollowedAuthorsResponse })
  list(@Req() req: Request) {
    return this.follows.list(signedInUser(req).id);
  }
}
