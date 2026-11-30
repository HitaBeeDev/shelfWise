import { Injectable } from "@nestjs/common";
import type { Sitemap, SitemapEntry } from "@shelfwise/shared";

import { PrismaService } from "../../prisma/prisma.service.js";

/** One active edition with the author and series pages it links to. */
export type SitemapRow = {
  slug: string;
  updatedAt: Date;
  authorSlugs: readonly string[];
  seriesSlug: string | null;
};

/**
 * Books as they are; each author and series once, dated by its newest edition. All three
 * sorted by slug, so the sitemap is stable between builds.
 */
export function buildSitemap(rows: readonly SitemapRow[]): Sitemap {
  const authors = new Map<string, Date>();
  const series = new Map<string, Date>();
  const keepNewest = (map: Map<string, Date>, slug: string, at: Date) => {
    const seen = map.get(slug);
    if (!seen || at > seen) map.set(slug, at);
  };
  for (const row of rows) {
    for (const slug of row.authorSlugs) keepNewest(authors, slug, row.updatedAt);
    if (row.seriesSlug) keepNewest(series, row.seriesSlug, row.updatedAt);
  }
  const entries = (pairs: Iterable<[string, Date]>): SitemapEntry[] =>
    [...pairs]
      .map(([slug, at]) => ({ slug, updatedAt: at.toISOString() }))
      .sort((a, b) => a.slug.localeCompare(b.slug));
  return {
    books: entries(rows.map((r) => [r.slug, r.updatedAt])),
    authors: entries(authors),
    series: entries(series),
  };
}

/** `sitemap.entries`: one query over the active editions (inactive ones are hidden pages). */
@Injectable()
export class SitemapService {
  constructor(private readonly prisma: PrismaService) {}

  async entries(): Promise<Sitemap> {
    const products = await this.prisma.product.findMany({
      where: { isActive: true },
      select: {
        slug: true,
        updatedAt: true,
        authors: { select: { author: { select: { slug: true } } } },
        work: { select: { series: { select: { slug: true } } } },
      },
    });
    return buildSitemap(
      products.map((p) => ({
        slug: p.slug,
        updatedAt: p.updatedAt,
        authorSlugs: p.authors.map((a) => a.author.slug),
        seriesSlug: p.work.series?.slug ?? null,
      })),
    );
  }
}
