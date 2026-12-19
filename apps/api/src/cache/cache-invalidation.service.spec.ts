import type { AppConfig } from "../config/config.module.js";
import type { RedisService } from "../redis/redis.service.js";
import { CacheInvalidationService, redisTagKey } from "./cache-invalidation.service.js";

const SECRET = "x".repeat(32);

describe("cache invalidation", () => {
  const redis = { isReady: true, sunion: vi.fn(), del: vi.fn() };
  const fetchMock = vi.fn<typeof fetch>();
  const make = (secret: string | null = SECRET) =>
    new CacheInvalidationService(
      redis as unknown as RedisService,
      {
        env: { WEB_ORIGIN: ["https://shop.example"], REVALIDATE_SECRET: secret ?? undefined },
      } as AppConfig,
    );

  beforeEach(() => {
    vi.clearAllMocks();
    vi.stubGlobal("fetch", fetchMock);
    redis.sunion.mockResolvedValue(["cache:books:list:a", "cache:book:dune"]);
    redis.del.mockResolvedValue(4);
    fetchMock.mockResolvedValue(new Response(null, { status: 200 }));
  });
  afterEach(() => vi.unstubAllGlobals());

  it("deletes tagged Redis keys and their tag sets, then revalidates the web once", async () => {
    await make().invalidate(["books", "book:dune", "books"]);
    expect(redis.sunion).toHaveBeenCalledWith(redisTagKey("books"), redisTagKey("book:dune"));
    expect(redis.del).toHaveBeenCalledWith(
      "cache:books:list:a",
      "cache:book:dune",
      "cache:tag:books",
      "cache:tag:book:dune",
    );
    expect(fetchMock).toHaveBeenCalledTimes(1);
    const [url, init] = fetchMock.mock.calls[0]!;
    expect(url).toBe("https://shop.example/api/revalidate");
    expect(init).toMatchObject({
      method: "POST",
      headers: { authorization: `Bearer ${SECRET}` },
      body: JSON.stringify({ tags: ["books", "book:dune"] }),
    });
  });

  it("clears work tags in Redis only: no web page uses them", async () => {
    await make().invalidate(["work:w1"]);
    expect(redis.sunion).toHaveBeenCalledWith(redisTagKey("work:w1"));
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("does nothing for no tags", async () => {
    await make().invalidate([]);
    expect(redis.sunion).not.toHaveBeenCalled();
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("skips the web call without a secret (local dev)", async () => {
    await make(null).invalidate(["books"]);
    expect(redis.del).toHaveBeenCalled();
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("never throws when Redis or the web app is down", async () => {
    redis.sunion.mockRejectedValue(Object.assign(new Error("down"), { code: "ECONNREFUSED" }));
    fetchMock.mockRejectedValue(new TypeError("fetch failed"));
    await expect(make().invalidate(["books"])).resolves.toBeUndefined();
    fetchMock.mockResolvedValue(new Response(null, { status: 401 }));
    await expect(make().invalidate(["books"])).resolves.toBeUndefined();
  });
});
