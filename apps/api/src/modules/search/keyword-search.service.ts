import { Injectable } from "@nestjs/common";

import { PrismaService } from "../../prisma/prisma.service.js";
import type { HardFilterContext } from "./hard-filters.js";
import { authorTypoHits } from "./keyword/author-typo-hits.js";
import { fullTextHits } from "./keyword/full-text-hits.js";
import { otherTitleHits } from "./keyword/other-title-hits.js";
import { publisherHits } from "./keyword/publisher-hits.js";
import { seriesHits } from "./keyword/series-hits.js";
import { titleHits } from "./keyword/title-hits.js";
import type { HardConstraints } from "./query-parse/parsed-query.js";

/**
 * The keyword half of hybrid search: several independent ranked lists over the same hard
 * filters (full text, title trigrams for typos, other titles, misspelt author names,
 * publishers, series), merged later by rank fusion.
 */
@Injectable()
export class KeywordSearchService {
  constructor(private readonly prisma: PrismaService) {}

  async search(text: string, hard: HardConstraints, ctx: HardFilterContext = {}) {
    const [fullText, title, otherTitles, author, publisher, series] = await Promise.all([
      fullTextHits(this.prisma, text, hard, ctx),
      titleHits(this.prisma, text, hard, ctx),
      otherTitleHits(this.prisma, text, hard, ctx),
      authorTypoHits(this.prisma, text, hard, ctx),
      publisherHits(this.prisma, text, hard, ctx),
      seriesHits(this.prisma, text, hard, ctx),
    ]);
    return { fullText, title, ...otherTitles, author, publisher, series };
  }
}
