import { Body, Controller, Get, HttpCode, HttpStatus, Post, Req, Res } from "@nestjs/common";
import { DEMO_ACCOUNTS } from "@shelfwise/shared";
import type { Request, Response } from "express";
import { ZodResponse } from "nestjs-zod";

import { signedInUser } from "../../common/request-user.js";
import { BodyDto, ResponseDto } from "../../common/validation.js";
import { AppConfig } from "../../config/config.module.js";
import { DemoStartLimit } from "../demo/demo-start-limit.js";
import { AuthService } from "./auth.service.js";
import { AuthProfileService } from "./auth-profile.service.js";
import { AuthSessions } from "./auth-sessions.js";
import { clearRefreshCookie, readRefreshCookie, setRefreshCookie } from "./refresh-cookie.js";

class RegisterBody extends BodyDto("auth.register") {}
class LoginBody extends BodyDto("auth.login") {}
class AuthResponse extends ResponseDto("auth.login") {}
class MeResponse extends ResponseDto("auth.me") {}

/**
 * Known gap: forgot / reset password are in the contract but not implemented yet.
 */
@Controller("auth")
export class AuthController {
  constructor(
    private readonly auth: AuthService,
    private readonly config: AppConfig,
    private readonly sessions: AuthSessions,
    private readonly profile: AuthProfileService,
    private readonly demoLimit: DemoStartLimit,
  ) {}

  private get production(): boolean {
    return this.config.env.NODE_ENV === "production";
  }

  @Post("register")
  @ZodResponse({ type: AuthResponse, status: HttpStatus.CREATED })
  async register(@Body() body: RegisterBody, @Res({ passthrough: true }) res: Response) {
    const { body: out, refreshToken } = await this.auth.register(body);
    setRefreshCookie(res, refreshToken, this.production);
    return out;
  }

  @Post("login")
  @ZodResponse({ type: AuthResponse, status: HttpStatus.OK })
  async login(
    @Req() req: Request,
    @Body() body: LoginBody,
    @Res({ passthrough: true }) res: Response,
  ) {
    if (body.email === DEMO_ACCOUNTS.guest.email) await this.demoLimit.check(req);
    const { body: out, refreshToken } = await this.auth.login(body);
    setRefreshCookie(res, refreshToken, this.production);
    return out;
  }

  /** On any failure the cookie is cleared so the browser stops sending it. */
  @Post("refresh")
  @ZodResponse({ type: AuthResponse, status: HttpStatus.OK })
  async refresh(@Req() req: Request, @Res({ passthrough: true }) res: Response) {
    try {
      const { body: out, refreshToken } = await this.sessions.refresh(readRefreshCookie(req));
      setRefreshCookie(res, refreshToken, this.production);
      return out;
    } catch (error) {
      clearRefreshCookie(res, this.production);
      throw error;
    }
  }

  @Post("logout")
  @HttpCode(HttpStatus.NO_CONTENT)
  async logout(@Req() req: Request, @Res({ passthrough: true }) res: Response) {
    await this.sessions.logout(readRefreshCookie(req));
    clearRefreshCookie(res, this.production);
  }

  @Post("logout-all")
  @HttpCode(HttpStatus.NO_CONTENT)
  async logoutAll(@Req() req: Request, @Res({ passthrough: true }) res: Response) {
    await this.sessions.logoutAll(signedInUser(req).id);
    clearRefreshCookie(res, this.production);
  }

  @Get("me")
  @ZodResponse({ type: MeResponse })
  me(@Req() req: Request) {
    return this.profile.me(signedInUser(req).id);
  }
}
