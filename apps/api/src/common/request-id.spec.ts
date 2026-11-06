import { Controller, Get, INestApplication, Logger } from "@nestjs/common";
import { APP_FILTER } from "@nestjs/core";
import { Test } from "@nestjs/testing";
import request from "supertest";
import type { App } from "supertest/types.js";

import { AllExceptionsFilter } from "./exception.filter.js";
import {
  applyRequestId,
  currentRequestId,
  REQUEST_ID_HEADER,
  RequestIdLogger,
  withRequestId,
} from "./request-id.js";
import { setupSwagger } from "./swagger.js";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;

@Controller("probe")
class ProbeController {
  private readonly logger = new Logger("Probe");

  @Get()
  async get() {
    // After an await, as a service calling the database would be.
    await new Promise((resolve) => setTimeout(resolve, 5));
    this.logger.log("handled");
    return { requestId: currentRequestId() };
  }

  @Get("fail")
  fail() {
    throw new Error("boom");
  }
}

describe("request IDs", () => {
  let app: INestApplication<App>;
  let output: string[];
  let logger: RequestIdLogger;

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({
      controllers: [ProbeController],
      providers: [{ provide: APP_FILTER, useClass: AllExceptionsFilter }],
    }).compile();
    logger = new RequestIdLogger({ colors: false });
    app = moduleRef.createNestApplication({ logger });
    // Same order as main.ts.
    applyRequestId(app);
    setupSwagger(app);
    // Quiet startup (route mapping lines); the tests below capture output themselves.
    const quiet = vi.spyOn(process.stdout, "write").mockReturnValue(true);
    await app.init();
    quiet.mockRestore();
  });

  beforeEach(() => {
    output = [];
    vi.spyOn(process.stdout, "write").mockImplementation((chunk) => {
      output.push(String(chunk));
      return true;
    });
    vi.spyOn(process.stderr, "write").mockImplementation((chunk) => {
      output.push(String(chunk));
      return true;
    });
  });

  afterEach(() => {
    vi.restoreAllMocks();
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

    for (const unsafe of ["x".repeat(129), "a b", "id\r\nX-Evil: 1".replace(/\r\n/, "%0d%0a")]) {
      const res = await get("/probe").set(REQUEST_ID_HEADER, unsafe).expect(200);
      expect(res.headers[REQUEST_ID_HEADER]).toMatch(UUID);
    }
  });

  it("covers routes outside Nest's router: Swagger and unknown paths", async () => {
    expect((await get("/docs/json").expect(200)).headers[REQUEST_ID_HEADER]).toMatch(UUID);
    const missing = await get("/nowhere").expect(404);
    expect(missing.body).toMatchObject({ requestId: missing.headers[REQUEST_ID_HEADER] });
  });

  it("puts the id on every log line written during the request", async () => {
    const res = await get("/probe").set(REQUEST_ID_HEADER, "trace-1").expect(200);
    expect(res.body).toEqual({ requestId: "trace-1" });
    expect(output.join("")).toMatch(/\[Probe\] \[req trace-1\] handled/);
  });

  it("puts the id on the log line of a 500 and in its body", async () => {
    const res = await get("/probe/fail").set(REQUEST_ID_HEADER, "trace-2").expect(500);
    expect(res.body).toMatchObject({ requestId: "trace-2" });
    expect(output.join("")).toMatch(/\[Exceptions\] \[req trace-2\] GET \/probe\/fail → 500/);
  });

  it("leaves log lines outside a request unchanged", () => {
    logger.log("startup", "Bootstrap");
    expect(output.join("")).toMatch(/\[Bootstrap\] startup/);
    expect(output.join("")).not.toContain("[req ");
  });

  it("can run code as part of a known request (jobs that carry the id along)", () => {
    expect(currentRequestId()).toBeUndefined();
    expect(withRequestId("job-9", () => currentRequestId())).toBe("job-9");
  });
});
