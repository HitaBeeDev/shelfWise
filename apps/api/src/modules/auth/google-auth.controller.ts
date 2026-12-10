import { Controller, Get, HttpCode, HttpStatus, Logger, Query, Req, Res } from "@nestjs/common";
import { ApiTags } from "@nestjs/swagger";
import { API_PREFIX, COOKIES } from "@shelfwise/shared";
import type { Request, Response } from "express";

import { readCookie } from "../../common/cookies.js";
import { OperationId } from "../../common/swagger.js";
import { AppConfig } from "../../config/config.module.js";
import { GoogleAccountError, GoogleAccountsService } from "./google-accounts.service.js";
import { GoogleSignInError } from "./google-id-token.js";
import { GoogleOAuth } from "./google-oauth.js";
import { setRefreshCookie } from "./refresh-cookie.js";

const GOOGLE_COOKIE = COOKIES.google;
const GOOGLE_COOKIE_PATH = `${API_PREFIX}/auth/google`;
const GOOGLE_ATTEMPT_MS = 10 * 60_000;

@ApiTags("Auth")
@Controller("auth")
export class GoogleAuthController {
  constructor(
    private readonly accounts: GoogleAccountsService,
    private readonly config: AppConfig,
    private readonly google: GoogleOAuth,
  ) {}

  private readonly log = new Logger("Auth");

  private get production(): boolean {
    return this.config.env.NODE_ENV === "production";
  }

  @Get("google")
  @OperationId("AuthController_startGoogle")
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
   * The state must match this browser's cookie, so callbacks can't be forged.
   */
  @Get("google/callback")
  @OperationId("AuthController_finishGoogle")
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
      const { refreshToken } = await this.accounts.googleSignIn(profile);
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
}
