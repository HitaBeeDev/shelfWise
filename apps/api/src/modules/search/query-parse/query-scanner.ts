import type { SearchChip, SearchConstraint } from "@shelfwise/shared";

import type { HardConstraints } from "./parsed-query.js";

// JavaScript's \b only knows ASCII letters, so "\büber" never matches. `\b` in these
// sources is rewritten to a Unicode word boundary.
const UNICODE_B = String.raw`(?:(?<![\p{L}\p{N}])(?=[\p{L}\p{N}])|(?<=[\p{L}\p{N}])(?![\p{L}\p{N}]))`;
export const rx = (source: string) =>
  new RegExp(source.replaceAll(String.raw`\b`, UNICODE_B), "iu");

export const NUM = String.raw`(\d{1,4}(?:[.,]\d{1,2})?)`;
export const CUR = String.raw`(?:€|eur(?:o|os)?\b)`;
export const YEAR = String.raw`(1[5-9]\d\d|20\d\d)`;
export const PAGES = String.raw`(?:pages?|pp\.?|seiten|s\.)`;

export const toCents = (n: string) => Math.round(Number(n.replace(",", ".")) * 100);
export const euro = (cents: number) => `€${cents % 100 ? (cents / 100).toFixed(2) : cents / 100}`;

/**
 * The query as the rules read it: each rule takes its phrase out of `rest`, so a later
 * rule never sees it and it never reaches the semantic text.
 */
export class QueryScanner {
  rest: string;
  readonly hard: HardConstraints = {};
  readonly chips: SearchChip[] = [];

  constructor(query: string) {
    this.rest = ` ${query.replace(/\s+/g, " ").trim()} `;
  }

  take(re: RegExp): RegExpExecArray | null {
    const match = re.exec(this.rest);
    if (match) this.cut(match.index, match[0].length);
    return match;
  }

  cut(index: number, length: number): void {
    this.rest = `${this.rest.slice(0, index)} ${this.rest.slice(index + length)}`;
  }

  chip(constraint: SearchConstraint, label: string): void {
    this.chips.push({ constraint, label });
  }
}
