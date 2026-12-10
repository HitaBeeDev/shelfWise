export const CACHE_STATS_INTERVAL_MS = 5 * 60_000;

/**
 * `cache:v1:book:…` → `book`, `search:v1:…` → `search`.
 */
export function keyFamily(key: string): string {
  const [first = "", , third = ""] = key.split(":");
  return first === "cache" ? third || "other" : first || "other";
}

export interface FamilyStats {
  hits: number;
  misses: number;
  /** Served from the database because Redis couldn't answer. */
  errors: number;
}

/** "book 120/8 (94% hits), books 40/12 (77%), …", busiest first. */
export function formatStats(stats: ReadonlyMap<string, FamilyStats>): string {
  return [...stats]
    .sort(([, a], [, b]) => b.hits + b.misses - (a.hits + a.misses))
    .map(([family, s]) => {
      const reads = s.hits + s.misses;
      const rate = reads === 0 ? 0 : Math.round((s.hits / reads) * 100);
      return `${family} ${s.hits}/${s.misses} (${rate}% hits${s.errors ? `, ${s.errors} errors` : ""})`;
    })
    .join(", ");
}

export class CacheStats {
  private stats = new Map<string, FamilyStats>();

  snapshot(): ReadonlyMap<string, FamilyStats> {
    return new Map([...this.stats].map(([k, v]) => [k, { ...v }]));
  }

  drain(): string {
    const line = formatStats(this.stats);
    this.stats = new Map();
    return line;
  }

  count(key: string, outcome: keyof FamilyStats): void {
    const family = keyFamily(key);
    const entry = this.stats.get(family) ?? { hits: 0, misses: 0, errors: 0 };
    entry[outcome]++;
    this.stats.set(family, entry);
  }
}
