import { addDays, type Order } from "@shelfwise/shared";

import type { Prisma } from "../../generated/prisma/client.js";

/** Midnight in Berlin on that day: UTC+1 in winter, UTC+2 in summer. */
function berlinStart(day: string): Date {
  for (const offset of ["+01:00", "+02:00"]) {
    const instant = new Date(`${day}T00:00:00${offset}`);
    const hour = new Intl.DateTimeFormat("en-GB", {
      timeZone: "Europe/Berlin",
      hour: "2-digit",
      hourCycle: "h23",
    }).format(instant);
    if (hour === "00") return instant;
  }
  return new Date(`${day}T00:00:00Z`);
}

/**
 * Dates are inclusive Berlin days. The caller scopes to the user's own orders.
 */
export function orderFilters(query: {
  q?: string;
  status?: Order["status"];
  from?: string;
  to?: string;
}): Prisma.OrderWhereInput {
  const where: Prisma.OrderWhereInput = {};
  if (query.q) {
    where.OR = [
      { number: { contains: query.q, mode: "insensitive" } },
      { items: { some: { title: { contains: query.q, mode: "insensitive" } } } },
    ];
  }
  if (query.status) where.status = query.status;
  if (query.from || query.to) {
    where.createdAt = {
      ...(query.from ? { gte: berlinStart(query.from) } : {}),
      // Before the next Berlin day starts (23 or 25 hours away on DST days).
      ...(query.to ? { lt: berlinStart(addDays(query.to, 1)) } : {}),
    };
  }
  return where;
}
