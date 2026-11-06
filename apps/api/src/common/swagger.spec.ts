import { Body, Controller, Get, INestApplication, Post, Query } from "@nestjs/common";
import { APP_INTERCEPTOR, APP_PIPE } from "@nestjs/core";
import { ApiBearerAuth, type OpenAPIObject } from "@nestjs/swagger";
import { Test } from "@nestjs/testing";
import { MAX_PAGE_SIZE } from "@shelfwise/shared";
import { ZodResponse, ZodSerializerInterceptor } from "nestjs-zod";
import request from "supertest";
import type { App } from "supertest/types.js";

import { BEARER_AUTH, setupSwagger } from "./swagger.js";
import { BodyDto, QueryDto, ResponseDto, ValidationPipe } from "./validation.js";

class RegisterBody extends BodyDto("auth.register") {}
class AuthResponse extends ResponseDto("auth.register") {}
class BookListQuery extends QueryDto("books.list") {}
class Me extends ResponseDto("auth.me") {}

const user = {
  id: "u1",
  email: "ada@example.com",
  name: "Ada",
  role: "CUSTOMER" as const,
  emailVerified: true,
};

@Controller("probe")
class ProbeController {
  @Post("register")
  @ZodResponse({ type: AuthResponse, status: 201 })
  register(@Body() body: RegisterBody) {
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
    return { ...user, googleLinked: false, hasPassword: true };
  }
}

type Schema = {
  $ref?: string;
  type?: string;
  properties?: Record<string, Schema>;
  required?: string[];
  maximum?: number;
  enum?: string[];
  default?: unknown;
};

describe("Swagger docs", () => {
  let app: INestApplication<App>;
  let document: OpenAPIObject;

  /** Follows a `#/components/schemas/…` ref to the schema it names. */
  const resolve = (schema: Schema): Schema =>
    schema.$ref ? (document.components!.schemas![schema.$ref.split("/").pop()!] as Schema) : schema;

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({
      controllers: [ProbeController],
      providers: [
        { provide: APP_PIPE, useClass: ValidationPipe },
        { provide: APP_INTERCEPTOR, useClass: ZodSerializerInterceptor },
      ],
    }).compile();
    app = moduleRef.createNestApplication();
    document = setupSwagger(app);
    await app.init();
  });

  afterAll(async () => {
    await app.close();
  });

  it("serves Swagger UI at /docs and the document at /docs/json", async () => {
    const ui = await request(app.getHttpServer()).get("/docs").expect(200);
    expect(ui.text).toContain("swagger-ui");
    const json = await request(app.getHttpServer()).get("/docs/json").expect(200);
    expect(json.body).toEqual(JSON.parse(JSON.stringify(document)));
  });

  it("documents a request body from its shared Zod schema", () => {
    const body = document.paths["/probe/register"]!.post!.requestBody as {
      content: Record<string, { schema: Schema }>;
    };
    const schema = resolve(body.content["application/json"]!.schema);
    expect(Object.keys(schema.properties!).sort()).toEqual(["email", "name", "password"]);
    expect(schema.required!.sort()).toEqual(["email", "name", "password"]);
  });

  it("documents query parameters one by one, with their limits and defaults", () => {
    const params = document.paths["/probe/books"]!.get!.parameters as {
      name: string;
      in: string;
      required?: boolean;
      schema: Schema;
    }[];
    const byName = Object.fromEntries(params.map((p) => [p.name, p]));
    expect(byName.limit).toMatchObject({ in: "query", schema: { maximum: MAX_PAGE_SIZE } });
    expect(byName.sort!.schema.default).toBe("relevance");
    expect(byName.genre?.required ?? false).toBe(false);
  });

  it("documents the response schema and status", () => {
    const responses = document.paths["/probe/register"]!.post!.responses as Record<
      string,
      { content: Record<string, { schema: Schema }> }
    >;
    const schema = resolve(responses["201"]!.content["application/json"]!.schema);
    expect(Object.keys(schema.properties!).sort()).toEqual(["accessToken", "user"]);
  });

  it("strips fields the response schema doesn't have", async () => {
    const res = await request(app.getHttpServer())
      .post("/probe/register")
      .send({ email: "ada@example.com", password: "correct horse", name: "Ada" })
      .expect(201);
    expect(res.body).toEqual({ accessToken: "token", user });
  });

  it("offers bearer auth in Swagger UI, sent only on routes that ask for it", () => {
    expect(document.components!.securitySchemes![BEARER_AUTH]).toMatchObject({
      type: "http",
      scheme: "bearer",
      bearerFormat: "JWT",
    });
    expect(document.paths["/probe/me"]!.get!.security).toEqual([{ [BEARER_AUTH]: [] }]);
    expect(document.paths["/probe/books"]!.get!.security).toBeUndefined();
  });
});
