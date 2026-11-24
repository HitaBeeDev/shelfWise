import { Body, Controller, Get, HttpStatus, Param, Post, Req } from "@nestjs/common";
import type { Request } from "express";
import { ZodResponse } from "nestjs-zod";

import { requestUser } from "../../../common/request-user.js";
import { BodyDto, ResponseDto } from "../../../common/validation.js";
import { CarrierService } from "./carrier.service.js";
import { SupportService } from "./support.service.js";

class TrackingResponse extends ResponseDto("tracking.get") {}
class SupportBody extends BodyDto("support.create") {}
class SupportResponse extends ResponseDto("support.create") {}
class SupportListResponse extends ResponseDto("support.list") {}

/** `GET /tracking/:trackingNumber` (public, simulated carrier; CHECKLIST 25.9). */
@Controller("tracking")
export class TrackingController {
  constructor(private readonly carrier: CarrierService) {}

  @Get(":trackingNumber")
  @ZodResponse({ type: TrackingResponse })
  get(@Param("trackingNumber") trackingNumber: string) {
    return this.carrier.tracking(trackingNumber);
  }
}

/** Support requests (CHECKLIST 25.9 / 25.14): guests and signed-in users write, users read. */
@Controller("support/requests")
export class SupportController {
  constructor(private readonly support: SupportService) {}

  @Post()
  @ZodResponse({ type: SupportResponse, status: HttpStatus.CREATED })
  create(@Req() req: Request, @Body() body: SupportBody) {
    return this.support.create(requestUser(req), body);
  }

  @Get()
  @ZodResponse({ type: SupportListResponse })
  list(@Req() req: Request) {
    return this.support.list(requestUser(req)!.id);
  }
}
