import type { SearchResponse } from "@shelfwise/shared";

import type { PrismaService } from "../../prisma/prisma.service.js";
import { SearchLogService } from "./search-log.service.js";

const SEARCH = "0190a000-0000-7000-8000-000000000001";
const BOOK = "0190a000-0000-7000-8000-000000000002";
const OTHER = "0190a000-0000-7000-8000-000000000003";

describe("SearchLogService", () => {
  const prisma = {
    searchLog: {
      create: vi.fn<(args: { data: Record<string, unknown> }) => Promise<unknown>>(),
      findUnique: vi.fn(),
      updateMany: vi.fn(),
    },
    product: { findUnique: vi.fn() },
  };
  const service = new SearchLogService(prisma as unknown as PrismaService);
  const response = {
    searchId: SEARCH,
    query: "Krimi unter 15 Euro",
    interpreted: { parsed: { hard: { priceMaxCents: 1500 }, soft: {}, semanticText: "" } },
    items: [{ id: BOOK }, { id: OTHER }],
  } as unknown as SearchResponse;

  beforeEach(() => vi.clearAllMocks());

  it("writes one row per search: query, parsed filters, shown ids, latency; no user", async () => {
    await service.record(response, 12.6);
    expect(prisma.searchLog.create).toHaveBeenCalledWith({
      data: {
        id: SEARCH,
        query: "Krimi unter 15 Euro",
        parsedFilters: response.interpreted.parsed,
        resultIds: [BOOK, OTHER],
        latencyMs: 13,
      },
      select: { id: true },
    });
    const data = prisma.searchLog.create.mock.calls[0]![0].data;
    expect(Object.keys(data).sort()).toEqual([
      "id",
      "latencyMs",
      "parsedFilters",
      "query",
      "resultIds",
    ]);
  });

  it("never fails the search when the insert fails", async () => {
    prisma.searchLog.create.mockRejectedValue(new Error("db down"));
    await expect(service.record(response, 5)).resolves.toBeUndefined();
  });

  it("records the first click on a book the search showed", async () => {
    prisma.searchLog.findUnique.mockResolvedValue({ resultIds: [BOOK, OTHER] });
    prisma.product.findUnique.mockResolvedValue({ id: OTHER });
    await service.recordClick({ searchId: SEARCH, productSlug: "other", position: 1 });
    expect(prisma.searchLog.updateMany).toHaveBeenCalledWith({
      where: { id: SEARCH, clickedId: null }, // a later click never overwrites the first
      data: { clickedId: OTHER },
    });
  });

  it.each([
    ["an unknown search", null, { id: BOOK }],
    ["a book the search didn't show", { resultIds: [BOOK] }, { id: OTHER }],
    ["an unknown book", { resultIds: [BOOK] }, null],
  ])("404s for %s", async (_why, search, product) => {
    prisma.searchLog.findUnique.mockResolvedValue(search);
    prisma.product.findUnique.mockResolvedValue(product);
    await expect(
      service.recordClick({ searchId: SEARCH, productSlug: "x", position: 0 }),
    ).rejects.toMatchObject({ status: 404 });
    expect(prisma.searchLog.updateMany).not.toHaveBeenCalled();
  });

  it("404s for a malformed search id without a database error", async () => {
    prisma.product.findUnique.mockResolvedValue({ id: BOOK });
    await expect(
      service.recordClick({ searchId: "srch_1", productSlug: "x", position: 0 }),
    ).rejects.toMatchObject({ status: 404 });
    expect(prisma.searchLog.findUnique).not.toHaveBeenCalled();
  });
});
