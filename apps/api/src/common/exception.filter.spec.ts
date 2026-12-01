import {
  Body,
  Controller,
  ForbiddenException,
  Get,
  INestApplication,
  Logger,
  NotFoundException,
  Post,
  ServiceUnavailableException,
} from "@nestjs/common";
import { APP_FILTER, APP_INTERCEPTOR, APP_PIPE } from "@nestjs/core";
import { Test } from "@nestjs/testing";
import { apiErrorSchema } from "@shelfwise/shared";
import { ZodResponse, ZodSerializerInterceptor } from "nestjs-zod";
import request from "supertest";
import type { App } from "supertest/types.js";

import { AppModule } from "../app.module.js";
import { AllExceptionsFilter } from "./exception.filter.js";
import { applyRequestId, currentRequestId, REQUEST_ID_HEADER } from "./request-id.js";
import { BodyDto, ResponseDto, ValidationPipe } from "./validation.js";

class RegisterBody extends BodyDto("auth.register") {}
class Me extends ResponseDto("auth.me") {}

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;

@Controller("probe")
class ProbeController {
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

describe("AllExceptionsFilter", () => {
  let app: INestApplication<App>;
  let logged: string[];

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({
      controllers: [ProbeController],
      providers: [
        { provide: APP_PIPE, useClass: ValidationPipe },
        { provide: APP_INTERCEPTOR, useClass: ZodSerializerInterceptor },
        { provide: APP_FILTER, useClass: AllExceptionsFilter },
      ],
    }).compile();
    app = moduleRef.createNestApplication({ logger: false });
    applyRequestId(app);
    await app.init();
  });

  beforeEach(() => {
    logged = [];
    vi.spyOn(Logger.prototype, "error").mockImplementation((message: unknown, stack?: unknown) => {
      // The request id the logger would print with the line.
      logged.push(`[req ${currentRequestId()}] ${String(message)}\n${String(stack)}`);
    });
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  afterAll(async () => {
    await app.close();
  });

  const get = (path: string) => request(app.getHttpServer()).get(path);

  /** The body matches the contract, and its requestId is the response header's. */
  function expectContractError(res: request.Response) {
    expect(apiErrorSchema.strict().parse(res.body)).toEqual(res.body);
    expect(res.headers[REQUEST_ID_HEADER]).toBe((res.body as { requestId: string }).requestId);
  }

  it("is registered globally by AppModule", () => {
    const providers = Reflect.getMetadata("providers", AppModule) as unknown[];
    expect(providers).toContainEqual({ provide: APP_FILTER, useClass: AllExceptionsFilter });
  });

  it("keeps the validation details and adds requestId", async () => {
    const res = await request(app.getHttpServer())
      .post("/probe/register")
      .send({ email: "nope" })
      .expect(400);
    expectContractError(res);
    expect(res.body).toMatchObject({
      statusCode: 400,
      error: "Bad Request",
      message: "Some fields need attention.",
      details: { fieldErrors: { email: ["Enter an email address like name@example.com."] } },
    });
    expect((res.body as { requestId: string }).requestId).toMatch(UUID);
  });

  it("shapes Nest's own exceptions, with or without a message", async () => {
    const missing = await get("/probe/missing").expect(404);
    expectContractError(missing);
    expect(missing.body).toMatchObject({ error: "Not Found", message: "No book with that slug." });
    expect(missing.body).not.toHaveProperty("details");

    const forbidden = await get("/probe/forbidden").expect(403);
    expectContractError(forbidden);
    expect(forbidden.body).toMatchObject({ error: "Forbidden", message: "Forbidden" });
  });

  it("shapes an unknown route", async () => {
    const res = await get("/nowhere").expect(404);
    expectContractError(res);
    expect(res.body).toMatchObject({ statusCode: 404, error: "Not Found" });
  });

  it("shapes malformed JSON and oversized bodies from the body parser", async () => {
    const malformed = await request(app.getHttpServer())
      .post("/probe/register")
      .set("content-type", "application/json")
      .send('{"email": ')
      .expect(400);
    expectContractError(malformed);

    const huge = await request(app.getHttpServer())
      .post("/probe/register")
      .send({ name: "x".repeat(200_000) })
      .expect(413);
    expectContractError(huge);
    expect(huge.body).toMatchObject({ error: "Payload Too Large" });
  });

  it("answers a bug with a bare 500 and logs the cause with the same requestId", async () => {
    const res = await get("/probe/crash").expect(500);
    expectContractError(res);
    expect(res.body).toMatchObject({
      statusCode: 500,
      error: "Internal Server Error",
      message: "Something went wrong on our side. Please try again.",
    });
    expect(JSON.stringify(res.body)).not.toContain("relation");
    const requestId = (res.body as { requestId: string }).requestId;
    expect(logged).toHaveLength(1);
    expect(logged[0]).toContain(`[req ${requestId}] GET /probe/crash → 500`);
    expect(logged[0]).toContain('relation "User" does not exist');
  });

  it("hides the message of a 5xx thrown on purpose, but logs it", async () => {
    const res = await get("/probe/unavailable").expect(503);
    expectContractError(res);
    expect(res.body).toMatchObject({ error: "Service Unavailable" });
    expect(JSON.stringify(res.body)).not.toContain("db.internal");
    expect(logged[0]).toContain("db.internal");
  });

  it("answers a response that breaks its own schema as a 500, not the broken data", async () => {
    const res = await get("/probe/bad-response").expect(500);
    expectContractError(res);
    expect(res.body).not.toHaveProperty("id");
  });

  it("reuses a safe x-request-id from the caller and replaces an unsafe one", async () => {
    const reused = await get("/probe/missing").set(REQUEST_ID_HEADER, "web-7f3a.1").expect(404);
    expect(reused.body).toMatchObject({ requestId: "web-7f3a.1" });
    expect(reused.headers[REQUEST_ID_HEADER]).toBe("web-7f3a.1");

    const unsafe = await get("/probe/missing").set(REQUEST_ID_HEADER, "x".repeat(500)).expect(404);
    expect((unsafe.body as { requestId: string }).requestId).toMatch(UUID);
  });
});
