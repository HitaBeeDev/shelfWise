import type { ResponseCache } from "../../cache/response-cache.js";
import type { PrismaService } from "../../prisma/prisma.service.js";
import {
  POPULAR_SEARCHES_TTL_SECONDS,
  PopularSearchesService,
} from "./popular-searches.service.js";

describe("PopularSearchesService", () => {
  const prisma = { $queryRaw: vi.fn<() => Promise<{ query: string }[]>>() };
  const cache = {
    wrap: vi.fn((_key: string, _options: unknown, load: () => Promise<unknown>) => load()),
  };
  const service = new PopularSearchesService(
    prisma as unknown as PrismaService,
    cache as unknown as ResponseCache,
  );

  beforeEach(() => vi.clearAllMocks());

  it("drops ISBNs and keeps at most six", async () => {
    prisma.$queryRaw.mockResolvedValue(
      ["krimi", "9783161484100", "fantasy", "isbn 3-16-148410-x", "a", "b", "c", "d", "e"].map(
        (query) => ({ query }),
      ),
    );
    const { queries } = await service.load(new Date("2026-11-22"));
    expect(queries).toEqual(["krimi", "fantasy", "a", "b", "c", "d"]);
  });

  it("caches the list for ten minutes under its own key", async () => {
    prisma.$queryRaw.mockResolvedValue([{ query: "krimi" }]);
    await expect(service.popular()).resolves.toEqual({ queries: ["krimi"] });
    expect(cache.wrap).toHaveBeenCalledWith(
      "cache:v1:popular-searches",
      { ttlSeconds: POPULAR_SEARCHES_TTL_SECONDS, tags: [] },
      expect.any(Function),
    );
  });
});
