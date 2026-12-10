import { type SearchConstraint, searchConstraintSchema } from "@shelfwise/shared";

import { firstParam } from "./first-param";
import { parsePageParam } from "./page-param";

type RawSearchParams = Record<string, string | string[] | undefined>;

export function parseSearchParams(params: RawSearchParams) {
  const q = firstParam(params.q)?.trim() ?? "";
  const ignored = (firstParam(params.ignore) ?? "")
    .split(",")
    .map((c) => searchConstraintSchema.safeParse(c.trim()))
    .flatMap((r): SearchConstraint[] => (r.success ? [r.data] : []));
  return { q, ignored, page: parsePageParam(params.page) };
}
