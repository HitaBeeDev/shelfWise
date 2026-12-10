import type { INestApplication } from "@nestjs/common";
import { Test } from "@nestjs/testing";
import request from "supertest";
import type { App } from "supertest/types.js";

import { AppModule } from "../src/app.module.js";
import { configureApp } from "../src/app.setup.js";
import { loadConfig } from "../src/config/config.module.js";
import { mountQueueBoard, QUEUE_BOARD_PATH } from "../src/queues/queue-board.js";

describe("queue board without a login", () => {
  it("isn't there at all", async () => {
    const module = await Test.createTestingModule({ imports: [AppModule] }).compile();
    const app = module.createNestApplication<INestApplication<App>>();
    const env = loadConfig().env;
    configureApp(app, env);
    expect(
      mountQueueBoard(app, { ...env, BULL_BOARD_USER: undefined, BULL_BOARD_PASSWORD: undefined }),
    ).toBeNull();
    await app.init();
    await request(app.getHttpServer()).get(QUEUE_BOARD_PATH).expect(404);
    await app.close();
  }, 60_000);
});
