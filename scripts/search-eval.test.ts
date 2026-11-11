// Keeps search-eval/queries.json honest (CHECKLIST 12.4): every labelled work exists in
// the seed catalog, the set is big and bilingual enough, and the four demo queries from
// the shop's home page are in it, word for word.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { describe, it } from "node:test";

interface EvalQuery {
  id: string;
  query: string;
  lang: "en" | "de";
  kinds: string[];
  expect: Record<string, unknown>;
  relevant: Record<string, 1 | 2>;
  exclude?: string[];
  pairOf?: string;
  note?: string;
}

const root = new URL("..", import.meta.url);
const { queries } = JSON.parse(readFileSync(new URL("search-eval/queries.json", root), "utf8")) as {
  queries: EvalQuery[];
};
const books = JSON.parse(readFileSync(new URL("data/raw/normalized/books.json", root), "utf8")) as {
  work: { openLibraryKey: string };
}[];
const workKeys = new Set(books.map((b) => b.work.openLibraryKey));

/** The home page's example prompts (apps/web/src/components/shop/ExamplePrompts.tsx). */
const prompts = readFileSync(
  new URL("apps/web/src/components/shop/ExamplePrompts.tsx", root),
  "utf8",
);
const demoQueries = [...prompts.matchAll(/\{ q: "([^"]+)", lang: "(en|de)" \}/g)].map((m) => m[1]);

describe("search-eval/queries.json", () => {
  it("has at least 40 queries in English and German", () => {
    assert.ok(queries.length >= 40, `${queries.length} queries`);
    assert.ok(queries.filter((q) => q.lang === "en").length >= 15);
    assert.ok(queries.filter((q) => q.lang === "de").length >= 15);
  });

  it("includes the four demo queries word for word", () => {
    assert.equal(demoQueries.length, 4);
    for (const demo of demoQueries) {
      assert.ok(
        queries.some((q) => q.query === demo && q.kinds.includes("demo")),
        `missing demo query: ${demo}`,
      );
    }
  });

  it("has unique ids and queries", () => {
    assert.equal(new Set(queries.map((q) => q.id)).size, queries.length);
    assert.equal(new Set(queries.map((q) => q.query)).size, queries.length);
  });

  it("labels only works that exist in the seed catalog, with grades 1 or 2", () => {
    for (const q of queries) {
      const keys = Object.keys(q.relevant);
      assert.ok(keys.length > 0, `${q.id}: no relevant works`);
      assert.ok(
        Object.values(q.relevant).some((g) => g === 2),
        `${q.id}: no grade-2 work`,
      );
      for (const key of [...keys, ...(q.exclude ?? [])]) {
        assert.ok(workKeys.has(key), `${q.id}: ${key} is not in the catalog`);
      }
      for (const grade of Object.values(q.relevant)) assert.ok(grade === 1 || grade === 2);
    }
  });

  it("never marks an excluded 'like X' work as relevant", () => {
    for (const q of queries) {
      for (const key of q.exclude ?? []) {
        assert.equal(q.relevant[key], undefined, `${q.id}: ${key} is both excluded and relevant`);
      }
    }
  });

  it("covers the checks 12.4 needs: like X, typos, authors, multilingual pairs, constraints", () => {
    const kinds = new Set(queries.flatMap((q) => q.kinds));
    for (const kind of [
      "like",
      "typo",
      "author",
      "multilingual",
      "price",
      "language",
      "pages",
      "year",
    ]) {
      assert.ok(kinds.has(kind), `no ${kind} query`);
    }
    for (const q of queries.filter((x) => x.pairOf)) {
      assert.ok(
        queries.some((p) => p.id === q.pairOf),
        `${q.id}: unknown pair ${q.pairOf}`,
      );
    }
  });
});
