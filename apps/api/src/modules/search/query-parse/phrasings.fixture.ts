import type { HardConstraints } from "./parsed-query.js";

/*
 * Each row pins the whole result, so a change that breaks one phrasing or leaks a
 * constraint into the embedded text fails in phrasing-table.spec.ts.
 */

export interface Expected {
  hard?: HardConstraints;
  short?: true;
  gift?: true;
  author?: string;
  like?: string;
  /** What gets embedded. */
  text: string;
}

/** Copied from apps/web/src/lib/example-prompts.ts (EXAMPLE_PROMPTS). */
export const DEMO_QUERIES: [string, Expected][] = [
  [
    "a cozy mystery set in winter under €15",
    { hard: { priceMaxCents: 1499, genre: "mystery" }, text: "cozy set in winter" },
  ],
  ["a short book for a train ride", { short: true, text: "" }],
  ["something like The Hobbit but for adults", { like: "The Hobbit", text: "for adults" }],
  [
    "ein spannender Krimi unter 12 Euro",
    { hard: { priceMaxCents: 1199, genre: "mystery" }, text: "spannender" },
  ],
];
