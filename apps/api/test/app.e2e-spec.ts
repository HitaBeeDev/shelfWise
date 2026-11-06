import { INestApplication } from "@nestjs/common";
import { Test, TestingModule } from "@nestjs/testing";
import { API_PREFIX } from "@shelfwise/shared";
import request from "supertest";
import { App } from "supertest/types.js";

import { AppModule } from "../src/app.module.js";
import { configureApp } from "../src/app.setup.js";
import { loadConfig } from "../src/config/config.module.js";

/** The real app, set up exactly as main.ts does (database required: `pnpm infra:up`). */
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

  it("serves the API under the global prefix only", async () => {
    await request(app.getHttpServer()).get(API_PREFIX).expect(200).expect("Hello World!");
    await request(app.getHttpServer()).get("/").expect(404);
  });

  it("serves the docs outside the prefix", async () => {
    await request(app.getHttpServer()).get("/docs").expect(200);
  });
});
