import request from "supertest";

import { ResponseCache } from "../src/cache/response-cache.js";
import { setup } from "./places.fixture.js";

describe("checkout places (OpenPLZ, faked) · lookup and cache", () => {
  const fixture = setup();
  const { code, places, calls } = fixture;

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
    await request(fixture.app.getHttpServer())
      .get("/api/v1/checkout/places")
      .query({ country: "FR", postalCode: "75001" })
      .expect(400);
  });

  it("a code nobody knows is an answer (cached); a failed lookup isn't", async () => {
    const unknown = code("9");
    fixture.answer = [];
    expect(await places("DE", unknown)).toEqual({ known: true, cities: [] });
    await places("DE", unknown);
    expect(calls).toHaveLength(1);

    const down = code("8").slice(0, 4);
    fixture.answer = null;
    expect(await places("CH", down)).toEqual({ known: false, cities: [] });
    fixture.answer = ["Zürich"];
    expect(await places("CH", down)).toEqual({ known: true, cities: ["Zürich"] });
    expect(calls).toEqual([`DE:${unknown}`, `CH:${down}`, `CH:${down}`]);
  });

  it("is cached under a versioned key", async () => {
    const plz = code("2");
    await places("DE", plz);
    expect(await fixture.app.get(ResponseCache).get(`places:v1:DE:${plz}`)).toEqual({
      known: true,
      cities: ["Berlin"],
    });
  });
});
