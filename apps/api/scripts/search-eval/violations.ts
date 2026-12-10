import type { EvalQuery } from "./labels.ts";

/**
 * Violation kinds as the checklist names them: every shown edition in a
 * query's **whole** ranked list is checked against the query's *labelled* constraints.
 */
export const VIOLATION_KINDS = ["price", "pages", "language", "author", "stock", "other"] as const;
export type ViolationKind = (typeof VIOLATION_KINDS)[number];
export type ViolationCounts = Record<ViolationKind, number>;

export const KIND_LABEL: Record<ViolationKind, string> = {
  price: "Over budget",
  pages: "Over the page limit",
  language: "Wrong language",
  author: "Wrong author",
  stock: "Out of stock or inactive",
  other: "Other (year, format, genre, the like-X book)",
};

export const kindOf = (v: string): ViolationKind =>
  v === "price" || v === "pages" || v === "language" || v === "author"
    ? v
    : v === "out-of-stock" || v === "inactive"
      ? "stock"
      : "other";

export const noViolations = () =>
  Object.fromEntries(VIOLATION_KINDS.map((k) => [k, 0])) as ViolationCounts;

export const totalViolations = (v: ViolationCounts) =>
  VIOLATION_KINDS.reduce((s, k) => s + v[k], 0);

/** Adds the kinds of constraint this query states to the running count. */
export function countStated(stated: ViolationCounts, q: EvalQuery, authorId: string | null) {
  if (q.expect.priceMaxCents !== undefined || q.expect.priceMinCents !== undefined) stated.price++;
  if (q.expect.pagesMax !== undefined) stated.pages++;
  if (q.expect.language) stated.language++;
  if (authorId) stated.author++;
  stated.stock++; // every query: results must always be in stock
  if (
    q.exclude?.length ||
    q.expect.genre ||
    q.expect.publishedYearMin !== undefined ||
    q.expect.publishedYearMax !== undefined
  )
    stated.other++;
}
