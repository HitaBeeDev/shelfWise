"use client";

import { Checkbox } from "@/components/ui/Checkbox";

import { InventoryTable } from "./InventoryTable";
import { useInventoryUrl } from "./use-inventory-url";

export function AdminInventory() {
  const { query, go } = useInventoryUrl();
  return (
    <div className="grid gap-6">
      <Checkbox
        label="Low stock only"
        description="Books at or below their alert threshold, including sold-out ones."
        checked={query.lowStockOnly === "true"}
        onChange={(e) => go({ low: e.target.checked })}
      />
      <InventoryTable />
    </div>
  );
}
