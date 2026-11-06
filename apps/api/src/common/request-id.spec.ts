import { Controller, Get, INestApplication } from "@nestjs/common";
import { APP_FILTER } from "@nestjs/core";
import { Test } from "@nestjs/testing";
import request from "supertest";
import type { App } from "supertest/types.js";

import { AllExceptionsFilter } from "./exception.filter.js";
import {
  applyRequestId,
  currentRequestId,
  REQUEST_ID_HEADER,
  withRequestId,
} from "./request-id.js";
import { setupSwagger } from "./swagger.js";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;

@Controller("probe")
class ProbeController {
  @Get()
  async get() {
    // After an await, as a service calling the database would be.
    await new Promise((resolve) => setTimeout(resolve, 5));
    return { requestId: currentRequestId() };
  }
}

/** Log lines carrying the id: src/common/logging.spec.ts. */
describe("request IDs", () => {
  let app: INestApplication<App>;

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({
      controllers: [ProbeController],
      providers: [{ provide: APP_FILTER, useClass: AllExceptionsFilter }],
    }).compile();
    app = moduleRef.createNestApplication({ logger: false });
    // Same order as main.ts.
    applyRequestId(app);
    setupSwagger(app);
    await app.init();
  });

  afterAll(async () => {
    await app.close();
  });

  const get = (path: string) => request(app.getHttpServer()).get(path);

  it("gives every response an id, the same one the code saw, across awaits", async () => {
    const res = await get("/probe").expect(200);
    expect(res.headers[REQUEST_ID_HEADER]).toMatch(UUID);
    expect(res.body).toEqual({ requestId: res.headers[REQUEST_ID_HEADER] });
  });

  it("gives each request its own id", async () => {
    const [a, b] = await Promise.all([get("/probe"), get("/probe")]);
    expect(a.headers[REQUEST_ID_HEADER]).not.toBe(b.headers[REQUEST_ID_HEADER]);
    expect(a.body).toEqual({ requestId: a.headers[REQUEST_ID_HEADER] });
    expect(b.body).toEqual({ requestId: b.headers[REQUEST_ID_HEADER] });
  });

  it("keeps a safe id from the caller and replaces an unsafe one", async () => {
    const kept = await get("/probe").set(REQUEST_ID_HEADER, "web-7f3a.1").expect(200);
    expect(kept.headers[REQUEST_ID_HEADER]).toBe("web-7f3a.1");

    for (const unsafe of ["x".repeat(129), "a b", "id%0d%0aX-Evil: 1"]) {
      const res = await get("/probe").set(REQUEST_ID_HEADER, unsafe).expect(200);
      expect(res.headers[REQUEST_ID_HEADER]).toMatch(UUID);
    }
  });

  it("covers routes outside Nest's router: Swagger and unknown paths", async () => {
    expect((await get("/docs/json").expect(200)).headers[REQUEST_ID_HEADER]).toMatch(UUID);
    const missing = await get("/nowhere").expect(404);
    expect(missing.body).toMatchObject({ requestId: missing.headers[REQUEST_ID_HEADER] });
  });

  it("can run code as part of a known request (jobs that carry the id along)", () => {
    expect(currentRequestId()).toBeUndefined();
    expect(withRequestId("job-9", () => currentRequestId())).toBe("job-9");
  });
});
