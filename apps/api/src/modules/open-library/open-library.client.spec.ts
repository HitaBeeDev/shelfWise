import type { AppConfig } from "../../config/config.module.js";
import type { RedisService } from "../../redis/redis.service.js";
import { OpenLibraryClient, OpenLibraryUnavailableError } from "./open-library.client.js";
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
  });
});
