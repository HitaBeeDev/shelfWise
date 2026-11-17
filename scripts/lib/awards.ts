// Awards and nominations from Wikidata (CHECKLIST 25.1). Pure: the query, and its rows
// → awards per Open Library work key.
//
// Wikidata links a book to its Open Library work (P648) and records "award received"
// (P166) and "nominated for" (P1411), with the year as a "point in time" (P585)
// qualifier. CC0, so it can be stored and shown without terms (docs/DATA_SOURCES.md).

import type { Award, BookSeed } from "@shelfwise/shared";

/** One SPARQL result row (application/sparql-results+json). */
export interface AwardRow {
  ol: { value: string };
  kind: { value: string };
  awardLabel: { value: string };
  year?: { value: string };
}

/** Works per query: the VALUES list stays well under Wikidata's limits. */
export const WORKS_PER_QUERY = 150;

export function awardsQuery(workKeys: string[]): string {
  for (const key of workKeys) {
    if (!/^OL\d+W$/.test(key)) throw new Error(`Not an Open Library work key: ${key}`);
  }
  return `SELECT ?ol ?kind ?awardLabel ?year WHERE {
  VALUES ?ol { ${workKeys.map((k) => `"${k}"`).join(" ")} }
  ?work wdt:P648 ?ol .
  { ?work p:P166 ?st . ?st ps:P166 ?award . BIND("won" AS ?kind) }
  UNION { ?work p:P1411 ?st . ?st ps:P1411 ?award . BIND("nominated" AS ?kind) }
  OPTIONAL { ?st pq:P585 ?t . BIND(YEAR(?t) AS ?year) }
  SERVICE wikibase:label { bd:serviceParam wikibase:language "en,de,mul". }
}`;
}

const byResultThenYear = (a: Award, b: Award) =>
  (a.result === b.result ? 0 : a.result === "won" ? -1 : 1) ||
  (a.year ?? 9999) - (b.year ?? 9999) ||
  a.name.localeCompare(b.name);

/**
 * Rows → awards per work key. An award with no English or German name (the label
 * service then returns its id, "Q137449821") is left out. A nomination for an award the
 * work then won is left out too: the win says it.
 */
export function awardsFromRows(rows: AwardRow[]): Map<string, Award[]> {
  const perWork = new Map<string, Award[]>();
  for (const row of rows) {
    const name = row.awardLabel.value.trim();
    if (!name || /^Q\d+$/.test(name) || name.length > 200) continue;
    const result = row.kind.value === "won" ? "won" : "nominated";
    const parsed = row.year ? Number(row.year.value) : NaN;
    const year = Number.isInteger(parsed) && parsed >= 1800 && parsed <= 2100 ? parsed : null;
    const list = perWork.get(row.ol.value) ?? [];
    list.push({ name, result, year });
    perWork.set(row.ol.value, list);
  }
  for (const [key, list] of perWork) {
    const seen = new Set<string>();
    const kept = list.filter((award) => {
      const id = `${award.result}|${award.name}|${award.year}`;
      if (seen.has(id)) return false;
      seen.add(id);
      return !(
        award.result === "nominated" &&
        list.some(
          (other) =>
            other.result === "won" &&
            other.name === award.name &&
            (other.year === award.year || other.year === null || award.year === null),
        )
      );
    });
    perWork.set(key, kept.sort(byResultThenYear).slice(0, 40));
  }
  return perWork;
}

/**
 * Puts each book's work awards on it. A work merged from duplicate keys (`groupCatalog`)
 * gets the awards of every key it was merged from. A year before the work first came
 * out is a Wikidata slip (The Road: "Tähtivaeltaja Award, 2001", published 2006): the
 * award stays, without the year.
 */
export function withAwards(
  books: BookSeed[],
  perWork: Map<string, Award[]>,
  workMerges: { from: string[]; into: string }[] = [],
): BookSeed[] {
  const sources = new Map<string, string[]>();
  for (const { from, into } of workMerges) sources.set(into, [into, ...from]);
  return books.map((book) => {
    const key = book.work.openLibraryKey;
    if (!key) return book;
    const first = book.work.firstPublishedYear;
    const all = (sources.get(key) ?? [key])
      .flatMap((k) => perWork.get(k) ?? [])
      .map((a) => (first && a.year && a.year < first ? { ...a, year: null } : a));
    const unique = [...new Map(all.map((a) => [`${a.result}|${a.name}|${a.year}`, a])).values()];
    return { ...book, work: { ...book.work, awards: unique.sort(byResultThenYear).slice(0, 40) } };
  });
}
