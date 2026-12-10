import {
  Body,
  Controller,
  Delete,
  HttpCode,
  HttpStatus,
  Patch,
  Post,
  Req,
  Res,
} from "@nestjs/common";
import type { Request, Response } from "express";
import { ZodResponse } from "nestjs-zod";

import { signedInUser } from "../../common/request-user.js";
import { BodyDto, ResponseDto } from "../../common/validation.js";
import { AppConfig } from "../../config/config.module.js";
import { clearRefreshCookie, setRefreshCookie } from "../auth/refresh-cookie.js";
import { AccountService } from "./account.service.js";
import { AccountDeletionService } from "./account-deletion.service.js";

class ProfileBody extends BodyDto("account.updateProfile") {}
class ProfileResponse extends ResponseDto("account.updateProfile") {}
class PasswordBody extends BodyDto("account.changePassword") {}
class DeleteBody extends BodyDto("account.delete") {}

@Controller("account")
export class AccountController {
  constructor(
    private readonly account: AccountService,
    private readonly deletion: AccountDeletionService,
    private readonly config: AppConfig,
  ) {}

  private get production(): boolean {
    return this.config.env.NODE_ENV === "production";
  }

  @Patch("profile")
  @ZodResponse({ type: ProfileResponse })
  updateProfile(@Req() req: Request, @Body() body: ProfileBody) {
    return this.account.updateProfile(signedInUser(req).id, body);
  }

  /** Answers with a new refresh cookie: every other session was signed out. */
  @Post("password")
  @HttpCode(HttpStatus.NO_CONTENT)
  async changePassword(
    @Req() req: Request,
    @Res({ passthrough: true }) res: Response,
    @Body() body: PasswordBody,
  ) {
    const { refreshToken } = await this.account.changePassword(signedInUser(req).id, body);
    setRefreshCookie(res, refreshToken, this.production);
  }

  @Delete()
  @HttpCode(HttpStatus.NO_CONTENT)
  async delete(
    @Req() req: Request,
    @Res({ passthrough: true }) res: Response,
    @Body() _body: DeleteBody,
  ) {
    await this.deletion.delete(signedInUser(req).id);
    clearRefreshCookie(res, this.production);
  }
}
