import { randomUUID } from "node:crypto";

import { searchInsightsSchema } from "@shelfwise/shared";

import { AdminSearchInsightsService } from "../src/modules/admin/admin-search-insights.service.js";
import { setup } from "./admin-tools.fixture.js";

describe("admin tools (database) · search insights", () => {
  const fixture = setup();
  const { logIds, api } = fixture;

  describe("GET /admin/search-insights", () => {
    const NOW = new Date("2399-03-10T12:00:00Z");
    const hoursAgo = (h: number) => new Date(NOW.getTime() - h * 3_600_000);

    beforeAll(async () => {
      const log = (
        query: string,
        results: number,
        clicked: boolean,
        latencyMs: number,
        at: Date,
      ) => {
        const id = randomUUID();
        logIds.push(id);
        const resultIds = Array.from({ length: results }, () => randomUUID());
        return {
          id,
          query,
          parsedFilters: {},
          resultIds,
          clickedId: clicked ? resultIds[0]! : null,
          latencyMs,
          createdAt: at,
        };
      };
      await fixture.prisma.searchLog.createMany({
        data: [
          log("like 1984", 10, true, 40, hoursAgo(1)),
          log("Like 1984 ", 10, false, 60, hoursAgo(2)), // the same query, typed differently
          log("like  1984", 10, true, 50, hoursAgo(3)),
          log("cosy crime", 8, false, 30, hoursAgo(4)),
          log("xqzw", 0, false, 20, hoursAgo(5)),
          log("xqzw", 0, false, 1000, hoursAgo(6)),
          log("old query", 5, true, 10, hoursAgo(24 * 8)), // outside 7 days
        ],
      });
    });

    it("answers in the contract's shape", async () => {
      searchInsightsSchema.parse(
        (await api().get("/api/v1/admin/search-insights?days=7").expect(200)).body,
      );
      await api().get("/api/v1/admin/search-insights?days=0").expect(400);
    });

    it("★ groups queries regardless of case and spaces; counts clicks and empty results", async () => {
      const insights = await fixture.app.get(AdminSearchInsightsService).insights(7, NOW);
      expect(insights.totalSearches).toBe(6);
      expect(insights.clickThroughRate).toBeCloseTo(2 / 6);
      expect(insights.zeroResultRate).toBeCloseTo(2 / 6);
      expect(insights.topQueries[0]).toEqual({
        query: "like 1984",
        count: 3,
        clickThroughRate: 2 / 3,
      });
      expect(insights.zeroResultQueries).toEqual([{ query: "xqzw", count: 2 }]);
      expect(insights.p95LatencyMs).toBeGreaterThan(60); // the slow one pulls the tail up
      expect(
        (await fixture.app.get(AdminSearchInsightsService).insights(30, NOW)).totalSearches,
      ).toBe(7);
    });
  });
});
