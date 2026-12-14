import { Body, Controller, Get, Post, Query } from "@nestjs/common";
import { ApiBearerAuth } from "@nestjs/swagger";
import { ZodResponse } from "nestjs-zod";

import { BEARER_AUTH } from "./swagger.js";
import { BodyDto, QueryDto, ResponseDto } from "./validation.js";

class LoginBody extends BodyDto("auth.login") {}
class AuthResponse extends ResponseDto("auth.login") {}
class BookListQuery extends QueryDto("books.list") {}
class Me extends ResponseDto("auth.me") {}

export const user = {
  id: "u1",
  email: "ada@example.com",
  name: "Ada",
  role: "CUSTOMER" as const,
  emailVerified: true,
};

@Controller("probe")
export class ProbeController {
  @Post("login")
  @ZodResponse({ type: AuthResponse, status: 201 })
  login(@Body() body: LoginBody) {
    // A field the contract doesn't have, as a database row would carry it.
    return { accessToken: "token", user: { ...user, email: body.email, passwordHash: "$argon2…" } };
  }

  @Get("books")
  books(@Query() query: BookListQuery) {
    return query;
  }

  @Get("me")
  @ApiBearerAuth(BEARER_AUTH)
  @ZodResponse({ type: Me })
  me() {
    return { ...user, hasPassword: true };
  }
}

export type Schema = {
  $ref?: string;
  type?: string;
  properties?: Record<string, Schema>;
  required?: string[];
  maximum?: number;
  enum?: string[];
  default?: unknown;
};
