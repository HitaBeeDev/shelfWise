import { Body, Controller, Get, INestApplication, Param, Post, Query } from "@nestjs/common";
import { APP_PIPE } from "@nestjs/core";
import { Test } from "@nestjs/testing";
import type { ValidationErrorDetails } from "@shelfwise/shared";
import { checkoutInputSchema, contract, registerInputSchema } from "@shelfwise/shared";
import request from "supertest";
import type { App } from "supertest/types.js";

import { AppModule } from "../app.module.js";
import { BodyDto, QueryDto, ValidationPipe } from "./validation.js";

class RegisterBody extends BodyDto("auth.register") {}
class CheckoutBody extends BodyDto("checkout.create") {}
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

/** The `details` of a 400 body, typed. */
function detailsOf(res: request.Response): ValidationErrorDetails {
  return (res.body as { details: ValidationErrorDetails }).details;
}

describe("request validation", () => {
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

  it("is registered globally by AppModule", () => {
    const providers = Reflect.getMetadata("providers", AppModule) as unknown[];
    expect(providers).toContainEqual({ provide: APP_PIPE, useClass: ValidationPipe });
  });

  it("uses the contract's schema itself, the one the web form runs", () => {
    expect(RegisterBody.schema).toBe(registerInputSchema);
    expect(RegisterBody.schema).toBe(contract["auth.register"].body);
    expect(CheckoutBody.schema).toBe(checkoutInputSchema);
  });

  it("hands the handler the parsed body (trimmed, lowercased)", async () => {
    const res = await request(app.getHttpServer())
      .post("/probe/register")
      .send({ email: "  Ada@Example.COM ", password: "correct horse", name: "  Ada  " })
      .expect(201);
    expect(res.body).toEqual({ email: "ada@example.com", password: "correct horse", name: "Ada" });
  });

  it("answers 400 in the contract's error shape, with the form's own messages", async () => {
    const res = await request(app.getHttpServer())
      .post("/probe/register")
      .send({ email: "not-an-email", password: "short" })
      .expect(400);
    expect(res.body).toEqual({
      statusCode: 400,
      error: "Bad Request",
      message: "Some fields need attention.",
      details: {
        fieldErrors: {
          email: ["Enter an email address like name@example.com."],
          password: ["Use at least 8 characters."],
          name: ["This field is required."],
        },
      },
    });
  });

  it("keys nested field errors by dot path, as React Hook Form names the field", async () => {
    const res = await request(app.getHttpServer())
      .post("/probe/checkout")
      .send({
        email: "ada@example.com",
        shippingMethod: "STANDARD",
        shippingAddress: {
          fullName: "Ada",
          line1: "Main St 1",
          postalCode: " ",
          city: "Berlin",
          country: "fr",
        },
      })
      .expect(400);
    const { fieldErrors } = detailsOf(res);
    expect(fieldErrors["shippingAddress.postalCode"]).toEqual(["Enter the postal code"]);
    // A message written on the schema wins over the plain defaults.
    expect(fieldErrors["shippingAddress.country"]).toEqual([
      "Choose Germany, Austria or Switzerland: we only ship there",
    ]);
  });

  it("puts a non-object body in formErrors", async () => {
    const res = await request(app.getHttpServer())
      .post("/probe/register")
      .set("content-type", "application/json")
      .send("[]")
      .expect(400);
    expect(detailsOf(res)).toEqual({ fieldErrors: {}, formErrors: ["Please check this value."] });
  });

  it("coerces the query string and applies defaults; plain params pass through", async () => {
    const res = await request(app.getHttpServer())
      .get("/probe/books/dune?page=2&inStock=false&priceMaxCents=1500")
      .expect(200);
    expect(res.body).toEqual({
      slug: "dune",
      query: { page: 2, limit: 24, inStock: false, priceMaxCents: 1500, sort: "relevance" },
    });
  });

  it("rejects a query over the page-size limit", async () => {
    const res = await request(app.getHttpServer()).get("/probe/books/dune?limit=500").expect(400);
    expect(detailsOf(res).fieldErrors).toEqual({ limit: ["Must be at most 100."] });
  });
});
