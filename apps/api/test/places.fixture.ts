import type { INestApplication } from "@nestjs/common";
import { Test } from "@nestjs/testing";
import { placesSchema } from "@shelfwise/shared";
import request from "supertest";
import type { App } from "supertest/types.js";

import { AppModule } from "../src/app.module.js";
import { configureApp } from "../src/app.setup.js";
import { loadConfig } from "../src/config/config.module.js";
import { PlacesSource } from "../src/modules/orders/places.source.js";
import { RedisService } from "../src/redis/redis.service.js";

export function setup() {
  let app: INestApplication<App>;
  const calls: string[] = [];
  let answer: string[] | null = ["Berlin"];
  const fake: PlacesSource = {
    townsFor: (country, postalCode) => {
      calls.push(`${country}:${postalCode}`);
      return Promise.resolve(answer);
    },
  };
  // A code per run, so cached answers from earlier runs don't count.
  const run = String(Date.now()).slice(-4);
  const code = (prefix: string) => `${prefix}${run}`.slice(0, 5);

  beforeAll(async () => {
    const module = await Test.createTestingModule({ imports: [AppModule] })
      .overrideProvider(PlacesSource)
      .useValue(fake)
      .compile();
    app = module.createNestApplication();
    configureApp(app, loadConfig().env);
    await app.init();
  }, 60_000);

  afterAll(async () => {
    const redis = app?.get(RedisService, { strict: false });
    const keys = await redis?.keys(`*places:v1:*${run}*`).catch(() => []);
    if (keys?.length) await redis.del(...keys);
    await app?.close();
  });

  beforeEach(() => {
    calls.length = 0;
    answer = ["Berlin"];
  });

  const places = async (country: string, postalCode: string) =>
    placesSchema.parse(
      (
        await request(app.getHttpServer())
          .get("/api/v1/checkout/places")
          .query({ country, postalCode })
          .expect(200)
      ).body,
    );

  return {
    code,
    places,
    calls,
    get app() {
      return app;
    },
    get answer() {
      return answer;
    },
    set answer(value: typeof answer) {
      answer = value;
    },
  };
}
