import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Logger,
  Post,
  Query,
  Req,
  Res,
} from "@nestjs/common";
import { API_PREFIX, COOKIES } from "@shelfwise/shared";
import type { Request, Response } from "express";
import { ZodResponse } from "nestjs-zod";

import { readCookie } from "../../common/cookies.js";
import { requestUser } from "../../common/request-user.js";
import { BodyDto, ResponseDto } from "../../common/validation.js";
import { AppConfig } from "../../config/config.module.js";
import { AuthService, GoogleAccountError } from "./auth.service.js";
import { GoogleOAuth, GoogleSignInError } from "./google-oauth.js";
import { clearRefreshCookie, readRefreshCookie, setRefreshCookie } from "./refresh-cookie.js";

class RegisterBody extends BodyDto("auth.register") {}
class LoginBody extends BodyDto("auth.login") {}
class VerifyEmailBody extends BodyDto("auth.verifyEmail") {}
class AuthResponse extends ResponseDto("auth.login") {}
class MeResponse extends ResponseDto("auth.me") {}

/** One Google round trip's state and PKCE verifier: httpOnly, only for the Google routes. */
const GOOGLE_COOKIE = COOKIES.google;
const GOOGLE_COOKIE_PATH = `${API_PREFIX}/auth/google`;
const GOOGLE_ATTEMPT_MS = 10 * 60_000;

/**
 * Contract `auth.*` (CHECKLIST 10.1). Who may call each route is enforced by
 * ContractAuthGuard from the contract's `auth` level; the routes that need a user read it
 * with `requestUser()`. Rate limits: the `auth` tier (register, login, verify, resend).
 * Google (10.2): `google` sends the browser to Google, `google/callback` signs in and
 * returns it to the website. Not built yet: forgot / reset password.
 */
@Controller("auth")
export class AuthController {
  constructor(
    private readonly auth: AuthService,
    private readonly config: AppConfig,
    private readonly google: GoogleOAuth,
  ) {}

  private readonly log = new Logger("Auth");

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

  /** Off to Google's account picker, with this attempt's state and verifier in a cookie. */
  @Get("google")
  @HttpCode(HttpStatus.FOUND)
  startGoogle(@Res() res: Response) {
    if (!this.google.enabled) return res.redirect(302, this.signInPage("google-off"));
    const attempt = this.google.newAttempt();
    res.cookie(GOOGLE_COOKIE, `${attempt.state}.${attempt.verifier}`, {
      httpOnly: true,
      secure: this.production,
      sameSite: "lax",
      path: GOOGLE_COOKIE_PATH,
      maxAge: GOOGLE_ATTEMPT_MS,
    });
    return res.redirect(302, this.google.authorizationUrl(attempt));
  }

  /**
   * Google sends the browser back here. The state must match this browser's cookie (no
   * forged callbacks); then the code becomes a profile, the profile an account, and the
   * browser goes to the website signed in, or back to sign-in with a reason.
   */
  @Get("google/callback")
  @HttpCode(HttpStatus.FOUND)
  async finishGoogle(
    @Req() req: Request,
    @Res() res: Response,
    @Query("code") code?: string,
    @Query("state") state?: string,
    @Query("error") denied?: string,
  ) {
    const [expected, verifier] = (readCookie(req.headers.cookie, GOOGLE_COOKIE) ?? "").split(".");
    res.clearCookie(GOOGLE_COOKIE, {
      httpOnly: true,
      secure: this.production,
      sameSite: "lax",
      path: GOOGLE_COOKIE_PATH,
    });
    if (denied) return res.redirect(302, this.signInPage());
    if (!code || !state || !expected || !verifier || state !== expected) {
      return res.redirect(302, this.signInPage("google"));
    }
    try {
      const profile = await this.google.profile(code, verifier);
      const { refreshToken } = await this.auth.googleSignIn(profile);
      setRefreshCookie(res, refreshToken, this.production);
      return res.redirect(302, `${this.config.env.WEB_ORIGIN[0]}/account`);
    } catch (error) {
      if (error instanceof GoogleAccountError) {
        return res.redirect(302, this.signInPage(`google-${error.reason}`));
      }
      if (error instanceof GoogleSignInError) {
        this.log.warn(`Google sign-in failed: ${error.message}`);
        return res.redirect(302, this.signInPage("google"));
      }
      throw error;
    }
  }

  private signInPage(error?: string): string {
    const url = `${this.config.env.WEB_ORIGIN[0]}/auth/signin`;
    return error ? `${url}?error=${error}` : url;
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
