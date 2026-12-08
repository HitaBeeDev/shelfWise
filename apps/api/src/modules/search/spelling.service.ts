import { Injectable, Logger } from "@nestjs/common";

import { PrismaService } from "../../prisma/prisma.service.js";
import { fold, type Vocabulary } from "./spelling.js";

/**
 * Building takes ~120 ms, and new titles reaching "Did you mean" half an hour late costs
 * nothing.
 */
export const VOCABULARY_TTL_MS = 30 * 60_000;

/**
 * Kept in memory: it's a few hundred kB and only zero-result searches need it. Concurrent
 * first requests share one load.
 */
@Injectable()
export class SpellingService {
  private readonly log = new Logger("Spelling");
  private cached: { vocabulary: Promise<Vocabulary>; at: number } | null = null;

  constructor(private readonly prisma: PrismaService) {}

  vocabulary(now = Date.now()): Promise<Vocabulary> {
    if (!this.cached || now - this.cached.at > VOCABULARY_TTL_MS) {
      const vocabulary = this.load().catch((error: unknown) => {
        this.log.warn(`Vocabulary not loaded: ${(error as Error).message}`);
        this.cached = null;
        return new Map() as Vocabulary;
      });
      this.cached = { vocabulary, at: now };
    }
    return this.cached.vocabulary;
  }

  private async load(): Promise<Vocabulary> {
    const rows = await this.prisma.$queryRaw<{ word: string; freq: number }[]>`
      WITH texts AS (
        SELECT p.title || ' ' || coalesce(p.subtitle, '') || ' ' || p.description
               || ' ' || p.publisher AS t
        FROM products p WHERE p.is_active
        UNION ALL
        SELECT w.title FROM works w
        WHERE EXISTS (SELECT 1 FROM products p WHERE p.work_id = w.id AND p.is_active)
        UNION ALL SELECT a.name FROM authors a
        UNION ALL SELECT s.name FROM series s
        UNION ALL SELECT g.name FROM genres g
      )
      SELECT w AS word, COUNT(*)::int AS freq
      FROM texts, regexp_split_to_table(lower(t), '[^[:alpha:]]+') AS w
      WHERE char_length(w) >= 3
      GROUP BY w`;
    const vocabulary = new Map<string, { word: string; freq: number }>();
    for (const { word, freq } of rows) {
      // "zafón" and "zafon" fold together: show the more common spelling, count both.
      const key = fold(word);
      const seen = vocabulary.get(key);
      vocabulary.set(key, {
        word: seen && seen.freq >= freq ? seen.word : word,
        freq: (seen?.freq ?? 0) + freq,
      });
    }
    return vocabulary;
  }
}
