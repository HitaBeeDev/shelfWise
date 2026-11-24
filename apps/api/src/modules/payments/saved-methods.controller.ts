import { Controller, Delete, Get, HttpCode, HttpStatus, Param, Req } from "@nestjs/common";
import type { Request } from "express";
import { ZodResponse } from "nestjs-zod";

import { requestUser } from "../../common/request-user.js";
import { ResponseDto } from "../../common/validation.js";
import { SavedMethodsService } from "./saved-methods.service.js";

class MethodsResponse extends ResponseDto("payments.methods") {}

const userId = (req: Request) => requestUser(req)!.id;

/** ★ Saved payment methods (CHECKLIST 25.8): signed-in only, the owner's own. */
@Controller("payments/methods")
export class SavedMethodsController {
  constructor(private readonly methods: SavedMethodsService) {}

  @Get()
  @ZodResponse({ type: MethodsResponse })
  list(@Req() req: Request) {
    return this.methods.list(userId(req));
  }

  @Delete(":id")
  @HttpCode(HttpStatus.NO_CONTENT)
  remove(@Req() req: Request, @Param("id") id: string) {
    return this.methods.remove(userId(req), id);
  }
}
