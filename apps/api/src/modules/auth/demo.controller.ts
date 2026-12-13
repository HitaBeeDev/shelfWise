import { Controller, HttpCode, HttpStatus, Post, Req, Res } from "@nestjs/common";
import type { Request, Response } from "express";
import { ZodResponse } from "nestjs-zod";

import { signedInUser } from "../../common/request-user.js";
import { ResponseDto } from "../../common/validation.js";
import { AppConfig } from "../../config/config.module.js";
import { DemoStartLimit } from "../demo/demo-start-limit.js";
import { DemoVisitors } from "../demo/demo-visitors.service.js";
import { AuthSessions } from "./auth-sessions.js";
import { setRefreshCookie } from "./refresh-cookie.js";

class DemoResponse extends ResponseDto("auth.demo") {}

@Controller("auth/demo")
export class DemoController {
  constructor(
    private readonly sessions: AuthSessions,
    private readonly visitors: DemoVisitors,
    private readonly limit: DemoStartLimit,
    private readonly config: AppConfig,
  ) {}

  @Post()
  @ZodResponse({ type: DemoResponse, status: HttpStatus.OK })
  async start(@Req() req: Request, @Res({ passthrough: true }) res: Response) {
    await this.limit.check(req);
    const { body, refreshToken } = await this.sessions.startDemo();
    setRefreshCookie(res, refreshToken, this.config.env.NODE_ENV === "production");
    return body;
  }

  @Post("reset")
  @HttpCode(HttpStatus.NO_CONTENT)
  async reset(@Req() req: Request) {
    await this.visitors.reset(signedInUser(req).id);
  }
}
