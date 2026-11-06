import { Writable } from "node:stream";

import { Body, Controller, Get, INestApplication, Logger, Post } from "@nestjs/common";
import { APP_FILTER } from "@nestjs/core";
import { Test } from "@nestjs/testing";
import { API_PREFIX } from "@shelfwise/shared";
import { Logger as PinoLogger, LoggerModule } from "nestjs-pino";
import request from "supertest";
import type { App } from "supertest/types.js";

import { AllExceptionsFilter } from "./exception.filter.js";
import { defaultLogLevel, pinoHttpOptions } from "./logging.js";
import { applyRequestId, REQUEST_ID_HEADER } from "./request-id.js";

type Line = Record<string, unknown> & { msg?: string; reqId?: string; level: number };

@Controller("probe")
class ProbeController {
  private readonly logger = new Logger("Probe");

  @Post("signup")
  signup(@Body() body: { email: string; password: string }) {
    // The careless log line the redact list exists for.
    this.logger.log({ email: body.email, user: { password: body.password, plan: "free" } });
    return { ok: true };
  }

  @Get("fail")
  fail() {
    throw new Error("boom");
  }

  @Get()
  ok() {
    return { ok: true };
  }
}

describe("structured logging", () => {
  let app: INestApplication<App>;
  const lines: Line[] = [];

  beforeAll(async () => {
    // Production settings, written into memory instead of stdout.
    const sink = new Writable({
      write(chunk: Buffer, _encoding, done) {
        for (const line of chunk.toString().split("\n").filter(Boolean)) {
          lines.push(JSON.parse(line) as Line);
        }
        done();
      },
    });
    const moduleRef = await Test.createTestingModule({
      imports: [
        LoggerModule.forRoot({
          pinoHttp: [pinoHttpOptions({ NODE_ENV: "production", LOG_LEVEL: "info" }), sink],
        }),
      ],
      controllers: [ProbeController],
      providers: [{ provide: APP_FILTER, useClass: AllExceptionsFilter }],
    }).compile();
    app = moduleRef.createNestApplication({ bufferLogs: true });
    app.useLogger(app.get(PinoLogger));
    applyRequestId(app);
    await app.init();
  });

  beforeEach(() => {
    lines.length = 0;
  });

  afterAll(async () => {
    await app.close();
  });

  const linesFor = (requestId: string) => lines.filter((l) => l.reqId === requestId);

  it("writes one JSON object per line, request lines with method, path and status only", async () => {
    await request(app.getHttpServer())
      .get("/probe?q=ada%40example.com&page=2")
      .set(REQUEST_ID_HEADER, "trace-ok")
      .set("authorization", "Bearer secret-token")
      .set("cookie", "sw_refresh=refresh-secret")
      .set("user-agent", "Mozilla/5.0 (Ada's laptop)")
      .expect(200);

    const [completed] = linesFor("trace-ok");
    expect(completed).toMatchObject({
      level: 30,
      reqId: "trace-ok",
      req: { method: "GET", path: "/probe" },
      res: { statusCode: 200 },
      msg: "request completed",
    });
    expect(completed!.req).toEqual({ method: "GET", path: "/probe" });
  });

  it("never writes headers, cookies, IPs, user agents or the query string", async () => {
    await request(app.getHttpServer())
      .get("/probe?q=ada%40example.com")
      .set("authorization", "Bearer secret-token")
      .set("cookie", "sw_refresh=refresh-secret")
      .set("user-agent", "Mozilla/5.0 (Ada's laptop)")
      .expect(200);
    const text = JSON.stringify(lines);
    for (const leak of [
      "secret-token",
      "refresh-secret",
      "Ada's laptop",
      "ada%40",
      "127.0.0.1",
      "::1",
    ]) {
      expect(text).not.toContain(leak);
    }
  });

  it("puts the request id on the code's own lines and redacts personal fields", async () => {
    await request(app.getHttpServer())
      .post("/probe/signup")
      .set(REQUEST_ID_HEADER, "trace-signup")
      .send({ email: "ada@example.com", password: "correct horse" })
      .expect(201);

    const own = linesFor("trace-signup").find((l) => l.context === "Probe");
    expect(own).toMatchObject({
      email: "[redacted]",
      user: { password: "[redacted]", plan: "free" },
    });
    const text = JSON.stringify(lines);
    expect(text).not.toContain("ada@example.com");
    expect(text).not.toContain("correct horse");
  });

  it("logs a 500 at error level with the stack, under the same request id as the body", async () => {
    const res = await request(app.getHttpServer()).get("/probe/fail").expect(500);
    const requestId = (res.body as { requestId: string }).requestId;
    const mine = linesFor(requestId);

    const filterLine = mine.find((l) => l.context === "Exceptions");
    expect(filterLine).toMatchObject({ level: 50, msg: "GET /probe/fail → 500" });
    expect(JSON.stringify(filterLine)).toContain("Error: boom");
    // pino-http's own line for the request ("request errored").
    expect(mine.find((l) => l.res !== undefined)).toMatchObject({
      level: 50,
      req: { method: "GET", path: "/probe/fail" },
      res: { statusCode: 500 },
    });
  });

  it("logs a 4xx as a warning", async () => {
    await request(app.getHttpServer()).get("/nowhere").set(REQUEST_ID_HEADER, "trace-404");
    expect(linesFor("trace-404").find((l) => l.msg === "request completed")).toMatchObject({
      level: 40,
    });
  });

  it("skips the platform's health checks", async () => {
    // The probe app has no such route: what matters is that nothing is logged for it.
    await request(app.getHttpServer())
      .get(`${API_PREFIX}/health`)
      .set(REQUEST_ID_HEADER, "trace-health");
    expect(linesFor("trace-health").filter((l) => l.msg === "request completed")).toEqual([]);
  });
});

describe("log level", () => {
  it("is debug locally, silent in tests, info in production, unless LOG_LEVEL says otherwise", () => {
    expect(defaultLogLevel({ NODE_ENV: "development" })).toBe("debug");
    expect(defaultLogLevel({ NODE_ENV: "test" })).toBe("silent");
    expect(defaultLogLevel({ NODE_ENV: "production" })).toBe("info");
    expect(defaultLogLevel({ NODE_ENV: "production", LOG_LEVEL: "warn" })).toBe("warn");
  });

  it("pretty-prints only in development", () => {
    expect(pinoHttpOptions({ NODE_ENV: "development" }).transport).toMatchObject({
      target: "pino-pretty",
    });
    expect(pinoHttpOptions({ NODE_ENV: "production" }).transport).toBeUndefined();
  });
});
