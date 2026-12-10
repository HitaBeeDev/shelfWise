import { Body, Controller, HttpCode, HttpStatus, Post, Req } from "@nestjs/common";
import { ApiTags } from "@nestjs/swagger";
import type { Request } from "express";

import { signedInUser } from "../../common/request-user.js";
import { OperationId } from "../../common/swagger.js";
import { BodyDto } from "../../common/validation.js";
import { EmailVerificationService } from "./email-verification.service.js";

class VerifyEmailBody extends BodyDto("auth.verifyEmail") {}

@ApiTags("Auth")
@Controller("auth")
export class EmailVerificationController {
  constructor(private readonly verification: EmailVerificationService) {}

  @Post("verify-email")
  @OperationId("AuthController_verifyEmail")
  @HttpCode(HttpStatus.NO_CONTENT)
  verifyEmail(@Body() body: VerifyEmailBody) {
    return this.verification.verifyEmail(body.token);
  }

  @Post("resend-verification")
  @OperationId("AuthController_resendVerification")
  @HttpCode(HttpStatus.NO_CONTENT)
  resendVerification(@Req() req: Request) {
    return this.verification.resendVerification(signedInUser(req).id);
  }
}
