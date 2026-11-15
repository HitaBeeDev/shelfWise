import { API_PREFIX, contract, type EndpointName } from "@shelfwise/shared";
import { describe, expect, it } from "vitest";

import {
  AREA_ORDER,
  MockAreasError,
  NOT_IN_API_YET,
  parseRealAreas,
  routeFor,
  servedByRealApi,
  stillMocked,
} from "./areas";

const path = (p: string) => `${API_PREFIX}${p}`;

describe("parseRealAreas", () => {
  it("reads the areas switched off so far", () => {
    expect([...parseRealAreas(undefined)]).toEqual([]);
    expect([...parseRealAreas("")]).toEqual([]);
    expect([...parseRealAreas("catalog, search")]).toEqual(["catalog", "search"]);
    expect([...parseRealAreas(AREA_ORDER.join(","))]).toEqual([...AREA_ORDER]);
  });

  it("★ refuses to skip an area or go out of order", () => {
    expect(() => parseRealAreas("search")).toThrow(MockAreasError);
    expect(() => parseRealAreas("catalog,auth")).toThrow(/in order: catalog,search/);
    expect(() => parseRealAreas("search,catalog")).toThrow(MockAreasError);
  });

  it("refuses unknown areas", () => {
    expect(() => parseRealAreas("catalog,feed")).toThrow(/unknown area "feed"/);
  });
});

describe("servedByRealApi", () => {
  const catalog = parseRealAreas("catalog");
  const throughAuth = parseRealAreas("catalog,search,auth");

  it("sends a switched-off area's routes to the API, the rest to the mock", () => {
    expect(servedByRealApi("GET", path("/books"), catalog)).toBe(true);
    expect(servedByRealApi("GET", path("/books/a-slug"), catalog)).toBe(true);
    expect(servedByRealApi("GET", path("/books/a-slug/similar"), catalog)).toBe(true);
    expect(servedByRealApi("GET", path("/authors/someone"), catalog)).toBe(true);
    expect(servedByRealApi("GET", path("/genres"), catalog)).toBe(true);
    expect(servedByRealApi("GET", path("/search"), catalog)).toBe(false);
    expect(servedByRealApi("GET", path("/cart"), catalog)).toBe(false);
  });

  it("★ keeps routes that need a signed-in user mocked until auth is real", () => {
    // A user signed in on the mock is nobody to the API.
    expect(servedByRealApi("POST", path("/books/a-slug/reviews"), catalog)).toBe(false);
    expect(servedByRealApi("POST", path("/books/a-slug/notify-me"), catalog)).toBe(false);
    expect(servedByRealApi("GET", path("/books/a-slug/reviews"), catalog)).toBe(true); // public
    expect(servedByRealApi("POST", path("/books/a-slug/reviews"), throughAuth)).toBe(true);
  });

  it("★ keeps routes the API doesn't serve yet mocked, and names them", () => {
    const search = parseRealAreas("catalog,search");
    expect(servedByRealApi("GET", path("/search"), search)).toBe(true);
    expect(servedByRealApi("GET", path("/search/suggest"), search)).toBe(false);
    expect(stillMocked(search)).toEqual(["search.suggest"]);
    expect(stillMocked(parseRealAreas("catalog"))).toEqual([]);
  });

  it("never forwards the mock's own control routes or unknown paths", () => {
    const all = parseRealAreas(AREA_ORDER.join(","));
    expect(servedByRealApi("POST", "/__mock/session", all)).toBe(false);
    expect(servedByRealApi("GET", path("/nope"), all)).toBe(false);
  });

  it("knows the area of every contract route (a new route group needs one)", () => {
    const all = parseRealAreas(AREA_ORDER.join(","));
    for (const [name, def] of Object.entries(contract) as [
      EndpointName,
      { method: string; path: string },
    ][]) {
      if (name.startsWith("health.")) continue; // the API's own, never called by the website
      const concrete = def.path.replace(/:\w+/g, "x");
      expect(routeFor(def.method, path(concrete))?.name, name).toBe(name);
      expect(servedByRealApi(def.method, path(concrete), all), name).toBe(
        !(name in NOT_IN_API_YET),
      );
    }
  });
});
