import { Body, Controller, Get, HttpCode, HttpStatus, Post, Req, Res } from "@nestjs/common";
import type { Request, Response } from "express";
import { ZodResponse } from "nestjs-zod";

import { requestUser } from "../../common/request-user.js";
import { BodyDto, ResponseDto } from "../../common/validation.js";
import { AppConfig } from "../../config/config.module.js";
import { AuthService } from "./auth.service.js";
import { clearRefreshCookie, readRefreshCookie, setRefreshCookie } from "./refresh-cookie.js";

class RegisterBody extends BodyDto("auth.register") {}
class LoginBody extends BodyDto("auth.login") {}
class VerifyEmailBody extends BodyDto("auth.verifyEmail") {}
class AuthResponse extends ResponseDto("auth.login") {}
class MeResponse extends ResponseDto("auth.me") {}

/**
 * Contract `auth.*` (CHECKLIST 10.1). Who may call each route is enforced by
 * ContractAuthGuard from the contract's `auth` level; the routes that need a user read it
 * with `requestUser()`. Rate limits: the `auth` tier (register, login, verify, resend).
 * Not built yet: forgot / reset password (needs a reset-token table), Google (10.2).
 */
@Controller("auth")
export class AuthController {
  constructor(
    private readonly auth: AuthService,
    private readonly config: AppConfig,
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
  async login(@Body() body: LoginBody, @Res({ passthrough: true }) res: Response) {
    const { body: out, refreshToken } = await this.auth.login(body);
    setRefreshCookie(res, refreshToken, this.production);
    return out;
  }

  /** Rotates the cookie; on any failure the cookie is cleared, so the browser stops sending it. */
  @Post("refresh")
  @ZodResponse({ type: AuthResponse, status: HttpStatus.OK })
  async refresh(@Req() req: Request, @Res({ passthrough: true }) res: Response) {
    try {
      const { body: out, refreshToken } = await this.auth.refresh(readRefreshCookie(req));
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
    await this.auth.logout(readRefreshCookie(req));
    clearRefreshCookie(res, this.production);
  }

  @Post("logout-all")
  @HttpCode(HttpStatus.NO_CONTENT)
  async logoutAll(@Req() req: Request, @Res({ passthrough: true }) res: Response) {
    await this.auth.logoutAll(requestUser(req)!.id);
    clearRefreshCookie(res, this.production);
  }

  @Get("me")
  @ZodResponse({ type: MeResponse })
  me(@Req() req: Request) {
    return this.auth.me(requestUser(req)!.id);
  }

  @Post("verify-email")
  @HttpCode(HttpStatus.NO_CONTENT)
  verifyEmail(@Body() body: VerifyEmailBody) {
    return this.auth.verifyEmail(body.token);
  }

  @Post("resend-verification")
  @HttpCode(HttpStatus.NO_CONTENT)
  resendVerification(@Req() req: Request) {
    return this.auth.resendVerification(requestUser(req)!.id);
  }
}
