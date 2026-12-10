import type { RedisService } from "../../redis/redis.service.js";
import type { OpenLibraryClient } from "./open-library.client.js";
import { OpenLibraryProvider } from "./open-library.provider.js";
import { OpenLibraryAnswerCache } from "./provider/answer-cache.service.js";
import { WORK_TTL_SECONDS } from "./provider/cache-policy.js";
import { OpenLibrarySearchPages } from "./provider/search-pages.service.js";

function providerWith(getJson: OpenLibraryClient["getJson"]) {
  const client = { getJson } as unknown as OpenLibraryClient;
  return new OpenLibraryProvider(
    client,
    new OpenLibrarySearchPages(client),
    new OpenLibraryAnswerCache(fakeRedis() as unknown as RedisService),
  );
}

/** Enough of Redis for the cache: GET, SET with EX and NX. */
function fakeRedis() {
  const store = new Map<string, string>();
  return {
    isReady: true,
    get: (key: string) => Promise.resolve(store.get(key) ?? null),
    set: (key: string, value: string, ...args: unknown[]) => {
      if (args.includes("NX") && store.has(key)) return Promise.resolve(null);
      store.set(key, value);
      return Promise.resolve("OK");
    },
  };
}

describe("OpenLibraryProvider cache (stale-while-revalidate)", () => {
  beforeEach(() => vi.useFakeTimers({ now: Date.parse("2026-12-03T12:00:00Z") }));
  afterEach(() => vi.useRealTimers());

  it("answers from cache while fresh, then stale at once while one refresh runs", async () => {
    let version = 1;
    const getJson = vi.fn(() => Promise.resolve({ description: `Version ${version}` }));
    const provider = providerWith(getJson);

    expect(await provider.workDescription("OL1W")).toBe("Version 1");
    expect(await provider.workDescription("OL1W")).toBe("Version 1");
    expect(getJson).toHaveBeenCalledTimes(1); // fresh: no request

    version = 2;
    vi.setSystemTime(Date.now() + (WORK_TTL_SECONDS + 1) * 1_000);
    // Stale: the old answer at once, and one refresh behind it (not one per caller).
    expect(
      await Promise.all([provider.workDescription("OL1W"), provider.workDescription("OL1W")]),
    ).toEqual(["Version 1", "Version 1"]);
    await vi.waitFor(() => expect(getJson).toHaveBeenCalledTimes(2));
    await vi.waitFor(async () => expect(await provider.workDescription("OL1W")).toBe("Version 2"));
    expect(getJson).toHaveBeenCalledTimes(2);
  });

  it("keeps the stale answer when the refresh fails", async () => {
    const getJson = vi
      .fn()
      .mockResolvedValueOnce({ description: "Kept" })
      .mockRejectedValueOnce(new Error("Open Library answered 503"));
    const provider = providerWith(getJson);
    expect(await provider.workDescription("OL2W")).toBe("Kept");
    vi.setSystemTime(Date.now() + (WORK_TTL_SECONDS + 1) * 1_000);
    expect(await provider.workDescription("OL2W")).toBe("Kept");
    await vi.waitFor(() => expect(getJson).toHaveBeenCalledTimes(2));
    expect(await provider.workDescription("OL2W")).toBe("Kept");
  });
});
