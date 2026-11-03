import assert from "node:assert/strict";
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join, relative } from "node:path";
import { describe, it } from "node:test";

import { pickCoverId } from "./covers.ts";

describe("pickCoverId", () => {
  it("takes the edition's first real cover id", () => {
    assert.equal(pickCoverId({ covers: [15219481, 14350866] }), 15219481);
  });

  it("skips deleted covers (-1) and falls back to the search index's id", () => {
    assert.equal(pickCoverId({ covers: [-1], searchCoverId: 8231856 }), 8231856);
  });

  it("returns null when there is none, so the shop draws the fallback cover", () => {
    assert.equal(pickCoverId({ covers: [], searchCoverId: null }), null);
    assert.equal(pickCoverId({}), null);
  });
});

/**
 * Covers by ISBN (or any identifier but cover id / OLID) are rate-limited to 100 per 5
 * minutes per IP and then 403. Every Open Library cover URL in the code must be built by
 * id, through openLibraryCoverUrl() in @shelfwise/shared.
 */
describe("Open Library cover URLs in the code", () => {
  const root = join(import.meta.dirname, "..", "..");
  const dirs = ["apps/web/src", "apps/api/src", "packages/shared/src", "scripts"];
  const skip = /node_modules|generated|\.next|dist|\.test\.ts$/;

  const files = (dir: string): string[] =>
    readdirSync(dir).flatMap((name) => {
      const path = join(dir, name);
      if (skip.test(path)) return [];
      if (statSync(path).isDirectory()) return files(path);
      return /\.(ts|tsx|mjs)$/.test(name) ? [path] : [];
    });

  const sources = dirs.flatMap((dir) => files(join(root, dir)));

  it("never request a cover by ISBN or other rate-limited identifiers", () => {
    for (const file of sources) {
      const text = readFileSync(file, "utf8");
      assert.doesNotMatch(
        text,
        /covers\.openlibrary\.org\/(?:b|a)\/(?:isbn|oclc|lccn|goodreads|librarything)\//i,
        relative(root, file),
      );
    }
  });

  it("build cover URLs only in openLibraryCoverUrl()", () => {
    const builders = sources.filter((file) =>
      /`https:\/\/covers\.openlibrary\.org\/b\/id\/\$\{/.test(readFileSync(file, "utf8")),
    );
    assert.deepEqual(
      builders.map((file) => relative(root, file)),
      ["packages/shared/src/schemas/product.ts"],
    );
  });
});
