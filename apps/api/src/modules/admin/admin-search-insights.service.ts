import { Injectable } from "@nestjs/common";
import type { SearchInsights } from "@shelfwise/shared";

import { PrismaService } from "../../prisma/prisma.service.js";

const DAY_MS = 86_400_000;
const TOP = 10;

/**
 * ★ `GET /admin/search-insights`: what shoppers search for, from `search_logs` over the
 * last `days` (rolling). Counted in SQL.
 * - Queries are grouped case- and space-insensitively ("Like 1984 " = "like 1984").
 * - Click-through: searches whose result someone clicked / all searches.
 * - Zero results: searches that showed nothing.
 * - p95 latency: the server's time to answer, 95th percentile.
 */
@Injectable()
export class AdminSearchInsightsService {
  constructor(private readonly prisma: PrismaService) {}

  async insights(days: number, now = new Date()): Promise<SearchInsights> {
    const since = new Date(now.getTime() - days * DAY_MS);

    const [totals] = (await this.prisma.$queryRaw<
      { total: bigint; clicked: bigint; zero: bigint; p95: number | null }[]
    >`
      SELECT COUNT(*) AS total,
             COUNT(clicked_id) AS clicked,
             COUNT(*) FILTER (WHERE cardinality(result_ids) = 0) AS zero,
             percentile_cont(0.95) WITHIN GROUP (ORDER BY latency_ms) AS p95
      FROM search_logs WHERE created_at >= ${since}
    `) as [{ total: bigint; clicked: bigint; zero: bigint; p95: number | null }];

    const top = await this.prisma.$queryRaw<{ query: string; count: bigint; clicked: bigint }[]>`
      SELECT lower(btrim(regexp_replace(query, '\\s+', ' ', 'g'))) AS query,
             COUNT(*) AS count, COUNT(clicked_id) AS clicked
      FROM search_logs WHERE created_at >= ${since}
      GROUP BY 1
      ORDER BY count DESC, query
      LIMIT ${TOP}
    `;

    const zero = await this.prisma.$queryRaw<{ query: string; count: bigint }[]>`
      SELECT lower(btrim(regexp_replace(query, '\\s+', ' ', 'g'))) AS query, COUNT(*) AS count
      FROM search_logs
      WHERE created_at >= ${since} AND cardinality(result_ids) = 0
      GROUP BY 1
      ORDER BY count DESC, query
      LIMIT ${TOP}
    `;

    const total = Number(totals.total);
    return {
      totalSearches: total,
      clickThroughRate: total ? Number(totals.clicked) / total : 0,
      zeroResultRate: total ? Number(totals.zero) / total : 0,
      p95LatencyMs: Math.round(totals.p95 ?? 0),
      topQueries: top.map((q) => ({
        query: q.query,
        count: Number(q.count),
        clickThroughRate: Number(q.clicked) / Number(q.count),
      })),
      zeroResultQueries: zero.map((q) => ({ query: q.query, count: Number(q.count) })),
    };
  }
}
