import type { AppConfig } from "../../config/config.module.js";
import type { RedisService } from "../../redis/redis.service.js";
import { OpenLibraryClient } from "./open-library.client.js";
import { OpenLibraryUnavailableError } from "./open-library-errors.js";
import { OpenLibraryRateLimiter } from "./rate-limit.js";

const redisDown = { isReady: false } as RedisService;
const config = { env: { OPEN_LIBRARY_CONTACT_EMAIL: "a@b.de" } } as AppConfig;

describe("OpenLibraryClient during an outage", () => {
  afterEach(() => vi.unstubAllGlobals());

  it("gives up after one timeout and fails fast while Open Library is down", async () => {
    const fetch = vi.fn().mockRejectedValue(
      Object.assign(new Error("The operation was aborted due to timeout"), {
        name: "TimeoutError",
      }),
    );
    vi.stubGlobal("fetch", fetch);
    const client = new OpenLibraryClient(config, new OpenLibraryRateLimiter(redisDown, config));

    await expect(client.getJson("/works/OL1W.json")).rejects.toBeInstanceOf(
      OpenLibraryUnavailableError,
    );
    expect(fetch).toHaveBeenCalledTimes(1);

    const started = Date.now();
    await expect(client.getJson("/works/OL2W.json")).rejects.toBeInstanceOf(
      OpenLibraryUnavailableError,
    );
    expect(fetch).toHaveBeenCalledTimes(1);
    expect(Date.now() - started).toBeLessThan(100);
    client.onModuleDestroy();
  });

  it("checks in the background until Open Library answers, keeping shoppers off it", async () => {
    vi.useFakeTimers();
    const timeout = Object.assign(new Error("timed out"), { name: "TimeoutError" });
    const fetch = vi.fn().mockRejectedValue(timeout);
    vi.stubGlobal("fetch", fetch);
    const client = new OpenLibraryClient(config, new OpenLibraryRateLimiter(redisDown, config));
    await expect(client.getJson("/works/OL1W.json")).rejects.toThrow();

    // Still down at the first check: the cool-down is renewed past the original 30s.
    await vi.advanceTimersByTimeAsync(20_000);
    expect(fetch).toHaveBeenCalledTimes(2);
    await vi.advanceTimersByTimeAsync(15_000);
    await expect(client.getJson("/works/OL2W.json")).rejects.toThrow();
    expect(fetch).toHaveBeenCalledTimes(2);

    // Back at the next check: no more checks.
    fetch.mockResolvedValue(new Response("{}"));
    await vi.advanceTimersByTimeAsync(5_000);
    expect(fetch).toHaveBeenCalledTimes(3);
    await vi.advanceTimersByTimeAsync(60_000);
    expect(fetch).toHaveBeenCalledTimes(3);
    client.onModuleDestroy();
    vi.useRealTimers();
  });
});
