import type { PrismaService } from "../../../prisma/prisma.service.js";

export interface KeywordHit {
  id: string;
  score: number;
}

/** What the keyword lists need from the database: raw SQL only. */
export type KeywordDb = Pick<PrismaService, "$queryRaw">;

export const toHits = (rows: { id: string; score: number }[]): KeywordHit[] =>
  rows.map((row) => ({ id: row.id, score: Number(row.score) }));

/** Ranks by name distance first; the query's own order (by rating) breaks ties. */
export function byDistance(rows: { id: string; distance: number }[], limit: number): KeywordHit[] {
  return rows
    .sort((a, b) => a.distance - b.distance) // stable, keeping the rating order within
    .slice(0, limit)
    .map((row) => ({ id: row.id, score: 1 / (1 + row.distance) }));
}
