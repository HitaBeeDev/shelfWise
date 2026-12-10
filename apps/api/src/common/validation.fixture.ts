import { Body, Controller, Get, INestApplication, Param, Post, Query } from "@nestjs/common";
import { APP_PIPE } from "@nestjs/core";
import { Test } from "@nestjs/testing";
import type { ValidationErrorDetails } from "@shelfwise/shared";
import request from "supertest";
import type { App } from "supertest/types.js";

import { BodyDto, QueryDto, ValidationPipe } from "./validation.js";

export class RegisterBody extends BodyDto("auth.register") {}
export class CheckoutBody extends BodyDto("checkout.create") {}
class BookListQuery extends QueryDto("books.list") {}

/** Echoes what the handler received, so the tests see the parsed value. */
@Controller("probe")
class ProbeController {
  @Post("register")
  register(@Body() body: RegisterBody) {
    return body;
  }

  @Post("checkout")
  checkout(@Body() body: CheckoutBody) {
    return body;
  }

  @Get("books/:slug")
  books(@Param("slug") slug: string, @Query() query: BookListQuery) {
    return { slug, query };
  }
}

export function detailsOf(res: request.Response): ValidationErrorDetails {
  return (res.body as { details: ValidationErrorDetails }).details;
}

export function setup() {
  let app: INestApplication<App>;

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({
      controllers: [ProbeController],
      providers: [{ provide: APP_PIPE, useClass: ValidationPipe }],
    }).compile();
    app = moduleRef.createNestApplication();
    await app.init();
  });

  afterAll(async () => {
    await app.close();
  });

  return {
    get app() {
      return app;
    },
  };
}
