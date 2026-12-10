import { INestApplication, Logger } from "@nestjs/common";
import { APP_FILTER, APP_INTERCEPTOR, APP_PIPE } from "@nestjs/core";
import { Test } from "@nestjs/testing";
import { apiErrorSchema } from "@shelfwise/shared";
import { ZodSerializerInterceptor } from "nestjs-zod";
import request from "supertest";
import type { App } from "supertest/types.js";

import { AllExceptionsFilter } from "./exception.filter.js";
import { ProbeController } from "./exception-probe.fixture.js";
import { applyRequestId, currentRequestId, REQUEST_ID_HEADER } from "./request-id.js";
import { ValidationPipe } from "./validation.js";

export function setup() {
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

  function expectContractError(res: request.Response) {
    expect(apiErrorSchema.strict().parse(res.body)).toEqual(res.body);
    expect(res.headers[REQUEST_ID_HEADER]).toBe((res.body as { requestId: string }).requestId);
  }

  return {
    get app() {
      return app;
    },
    expectContractError,
    get,
    get logged() {
      return logged;
    },
  };
}
