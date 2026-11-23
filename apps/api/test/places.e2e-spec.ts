import type { INestApplication } from "@nestjs/common";
import { Test } from "@nestjs/testing";
import { placesSchema } from "@shelfwise/shared";
import request from "supertest";
import type { App } from "supertest/types.js";

import { AppModule } from "../src/app.module.js";
import { configureApp } from "../src/app.setup.js";
import { ResponseCache } from "../src/cache/response-cache.js";
import { loadConfig } from "../src/config/config.module.js";
import { PlacesSource } from "../src/modules/orders/places.source.js";
import { RedisService } from "../src/redis/redis.service.js";

/**
 * ★ Postal code ↔ town for checkout (CHECKLIST 25.7): public, never an error, a code
 * that can't exist isn't looked up, answers are cached, failures aren't. A fake source:
 * no network in tests.
 */
describe("checkout places (OpenPLZ, faked)", () => {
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

  it("looks a code up once, then answers from the cache", async () => {
    const plz = code("1");
    expect(await places("DE", plz)).toEqual({ known: true, cities: ["Berlin"] });
    expect(await places("de", ` ${plz} `)).toEqual({ known: true, cities: ["Berlin"] });
    expect(calls).toEqual([`DE:${plz}`]);
  });

  it("doesn't look up a code that can't exist; other countries are refused", async () => {
    expect(await places("DE", "1234")).toEqual({ known: false, cities: [] });
    expect(await places("AT", "10115")).toEqual({ known: false, cities: [] });
    expect(await places("DE", "abcde")).toEqual({ known: false, cities: [] });
    expect(calls).toEqual([]);
    await request(app.getHttpServer())
      .get("/api/v1/checkout/places")
      .query({ country: "FR", postalCode: "75001" })
      .expect(400);
  });

  it("a code nobody knows is an answer (cached); a failed lookup isn't", async () => {
    const unknown = code("9");
    answer = [];
    expect(await places("DE", unknown)).toEqual({ known: true, cities: [] });
    await places("DE", unknown);
    expect(calls).toHaveLength(1);

    const down = code("8").slice(0, 4);
    answer = null;
    expect(await places("CH", down)).toEqual({ known: false, cities: [] });
    answer = ["Zürich"];
    expect(await places("CH", down)).toEqual({ known: true, cities: ["Zürich"] });
    expect(calls).toEqual([`DE:${unknown}`, `CH:${down}`, `CH:${down}`]);
  });

  it("is cached under a versioned key", async () => {
    const plz = code("2");
    await places("DE", plz);
    expect(await app.get(ResponseCache).get(`places:v1:DE:${plz}`)).toEqual({
      known: true,
      cities: ["Berlin"],
    });
  });
});
