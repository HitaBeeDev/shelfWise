import { Injectable, Logger } from "@nestjs/common";

import { PrismaService } from "../../prisma/prisma.service.js";
import { fold, type Vocabulary } from "./spelling.js";

/**
 * Rebuilt at most this often. The catalog changes slowly, a new title's words reaching
 * "Did you mean" half an hour late costs nothing, and building it takes ~120 ms (≈9.5k
 * words from 374 books).
 */
export const VOCABULARY_TTL_MS = 30 * 60_000;

/**
 * The catalog's vocabulary for "Did you mean …?" (spelling.ts), kept in memory: only
 * zero-result searches ask for it, and it is a few hundred kB. Concurrent first requests
 * share one load; a failed load is retried on the next request.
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
      // "zafón" and "zafon" fold together: show the more used spelling, count both.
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
