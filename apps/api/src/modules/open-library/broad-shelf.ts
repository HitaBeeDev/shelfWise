/*
 * Fiction or non-fiction for books with no subjects at all, common in German records.
 * Compares the book's embedding with the average of the shop's fiction and non-fiction
 * books; only a clear lead decides, and never a specific genre, which would be a guess.
 *
 * Measured on 482 embedded books: 91.5% right when forced, 96.9% with a lead of at least
 * 0.04. SHELVE_MARGIN is stricter than that.
 */

export const SHELVE_MARGIN = 0.05;

export type BroadShelf = "fiction" | "non-fiction";

function cosine(a: readonly number[], b: readonly number[]): number {
  let dot = 0;
  let na = 0;
  let nb = 0;
  for (let i = 0; i < a.length; i++) {
    dot += a[i]! * b[i]!;
    na += a[i]! * a[i]!;
    nb += b[i]! * b[i]!;
  }
  return na === 0 || nb === 0 ? 0 : dot / Math.sqrt(na * nb);
}

export function broadShelfOf(
  vector: readonly number[],
  centroids: Readonly<Record<BroadShelf, readonly number[]>>,
  margin = SHELVE_MARGIN,
): BroadShelf | null {
  const fiction = cosine(vector, centroids.fiction);
  const nonFiction = cosine(vector, centroids["non-fiction"]);
  if (Math.abs(fiction - nonFiction) < margin) return null;
  return fiction > nonFiction ? "fiction" : "non-fiction";
}
