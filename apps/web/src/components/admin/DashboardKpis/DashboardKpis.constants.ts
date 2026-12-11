"use client";

import type { AdminKpis } from "@shelfwise/shared";

export const PERIODS = [
  { key: "today", label: "Today" },
  { key: "last7Days", label: "Last 7 days" },
  { key: "last30Days", label: "Last 30 days" },
] as const satisfies { key: keyof AdminKpis["orders"]; label: string }[];

export const count = new Intl.NumberFormat("en-GB");
