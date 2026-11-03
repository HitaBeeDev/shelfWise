import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { GENRES } from "../apps/api/prisma/seed/genres.ts";
import { SUBJECTS } from "./catalog-plan.ts";
import { GENRE_RULES } from "./lib/genres.ts";

describe("catalog plan and the seed's genre tree", () => {
  it("every genre the pipeline can assign exists in the seed (and so in the shop)", () => {
    const seeded = new Set(GENRES.map((genre) => genre.slug));
    for (const genre of [...SUBJECTS.map((s) => s.genre), ...GENRE_RULES.map((r) => r.genre)]) {
      assert.ok(seeded.has(genre), genre);
    }
  });

  it("every seeded subgenre can be reached by a catalog subject", () => {
    const planned = new Set(SUBJECTS.map((s) => s.genre));
    for (const genre of GENRES.filter((g) => g.parent !== null)) {
      assert.ok(planned.has(genre.slug as never), genre.slug);
    }
  });
});
