import type { PrismaService } from "../../prisma/prisma.service.js";
import { KeywordSearchService } from "./keyword-search.service.js";

describe("KeywordSearchService", () => {
  const queryRaw = vi.fn();
  const service = new KeywordSearchService({ $queryRaw: queryRaw } as unknown as PrismaService);

  beforeEach(() => vi.clearAllMocks());

  it("runs every list at once and skips the database when there's nothing to match", async () => {
    queryRaw.mockResolvedValue([]);
    expect(await service.search("in", {})).toEqual({
      fullText: [],
      title: [],
      originalTitle: [],
      translatedTitle: [],
      wholeOtherTitle: [],
      author: [],
      publisher: [],
      series: [],
    });
    expect(queryRaw).not.toHaveBeenCalled();
    await service.search("winter", {});
    // full text, title, other titles, author candidates, publisher candidates, series
    expect(queryRaw).toHaveBeenCalledTimes(6);
  });
});
