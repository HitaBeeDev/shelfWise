import {
  Body,
  Controller,
  ForbiddenException,
  Get,
  NotFoundException,
  Post,
  ServiceUnavailableException,
} from "@nestjs/common";
import { ZodResponse } from "nestjs-zod";

import { BodyDto, ResponseDto } from "./validation.js";

class RegisterBody extends BodyDto("auth.register") {}
class Me extends ResponseDto("auth.me") {}

export const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;

@Controller("probe")
export class ProbeController {
  @Post("register")
  register(@Body() body: RegisterBody) {
    return body;
  }

  @Get("missing")
  missing() {
    throw new NotFoundException("No book with that slug.");
  }

  @Get("forbidden")
  forbidden() {
    throw new ForbiddenException();
  }

  @Get("crash")
  crash() {
    throw new Error('relation "User" does not exist at character 15');
  }

  @Get("unavailable")
  unavailable() {
    throw new ServiceUnavailableException("Postgres at db.internal:5432 refused the connection");
  }

  @Get("bad-response")
  // @ts-expect-error: the point is a handler returning something its schema rejects.
  @ZodResponse({ type: Me })
  badResponse() {
    return { id: "u1" };
  }
}
