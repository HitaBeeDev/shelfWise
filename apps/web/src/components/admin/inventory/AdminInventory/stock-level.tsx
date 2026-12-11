"use client";

import type { InventoryRow } from "@shelfwise/shared";

export function stockLevel(row: Pick<InventoryRow, "stock" | "lowStockThreshold">) {
  if (row.stock === 0) return { label: "Sold out", tone: "danger" } as const;
  if (row.stock <= row.lowStockThreshold) return { label: "Low", tone: "warning" } as const;
  return { label: "In stock", tone: "success" } as const;
}
