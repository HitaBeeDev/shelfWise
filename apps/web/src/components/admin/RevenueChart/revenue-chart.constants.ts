import type { AdminKpis } from "@shelfwise/shared";

export type Point = AdminKpis["revenueSeries"][number];

export const dayShort = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short" });

export const dayLong = new Intl.DateTimeFormat("en-GB", {
  weekday: "short",
  day: "numeric",
  month: "short",
});
