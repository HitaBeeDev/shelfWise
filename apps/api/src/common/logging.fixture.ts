import { Writable } from "node:stream";

import { Body, Controller, Get, INestApplication, Logger, Post } from "@nestjs/common";
import { APP_FILTER } from "@nestjs/core";
import { Test } from "@nestjs/testing";
import { Logger as PinoLogger, LoggerModule } from "nestjs-pino";
import type { App } from "supertest/types.js";

import { AllExceptionsFilter } from "./exception.filter.js";
import { pinoHttpOptions } from "./logging.js";
import { applyRequestId } from "./request-id.js";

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

export function setup() {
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

  return {
    get app() {
      return app;
    },
    linesFor,
    lines,
  };
}
