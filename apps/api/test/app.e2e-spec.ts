import { INestApplication } from "@nestjs/common";
import { Test, TestingModule } from "@nestjs/testing";
import { API_PREFIX, healthSchema } from "@shelfwise/shared";
import request from "supertest";
import { App } from "supertest/types.js";

import { AppModule } from "../src/app.module.js";
import { configureApp } from "../src/app.setup.js";
import { loadConfig } from "../src/config/config.module.js";

/**
 * The real app, set up exactly as main.ts does, against the local Postgres and Redis
 * (Homebrew Postgres 17 on 5433 + Redis, see README; CI's integration job provides both).
 */
describe("App (e2e)", () => {
  let app: INestApplication<App>;

  beforeEach(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleFixture.createNestApplication();
    configureApp(app, loadConfig().env);
    await app.init();
  });

  afterEach(async () => {
    await app.close();
  });

  it("is live", async () => {
    const res = await request(app.getHttpServer()).get(`${API_PREFIX}/health`).expect(200);
    expect(res.body).toEqual({ status: "ok" });
  });

  it("is ready: the real database and Redis answer", async () => {
    const res = await request(app.getHttpServer()).get(`${API_PREFIX}/health/ready`).expect(200);
    expect(healthSchema.parse(res.body)).toEqual({
      status: "ok",
      checks: { database: "up", redis: "up" },
    });
  });

  it("serves nothing outside the prefix but the docs", async () => {
    await request(app.getHttpServer()).get("/health").expect(404);
    await request(app.getHttpServer()).get("/docs").expect(200);
  });
});
