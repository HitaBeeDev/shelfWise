import { orderStatusSchema } from "@shelfwise/shared";

import { firstParam } from "@/lib/first-param";

import { OrderFilters } from "./order-filters.types";

export const DAY = /^\d{4}-\d{2}-\d{2}$/;

/** From the page's search params; anything malformed is dropped, not an error. */
export function parseOrderFilters(
  params: Record<string, string | string[] | undefined>,
): OrderFilters {
  const q = firstParam(params.q)?.trim().slice(0, 100);
  const status = orderStatusSchema.safeParse(firstParam(params.status));
  const from = firstParam(params.from);
  const to = firstParam(params.to);
  return {
    ...(q ? { q } : {}),
    ...(status.success ? { status: status.data } : {}),
    ...(from && DAY.test(from) ? { from } : {}),
    ...(to && DAY.test(to) ? { to } : {}),
  };
}
