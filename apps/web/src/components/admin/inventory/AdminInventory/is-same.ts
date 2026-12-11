import { adminKeys } from "@/lib/query-keys/admin-keys";

import { Query } from "./AdminInventory.types";

export function isSame(key: readonly unknown[], query: Query) {
  return JSON.stringify(key) === JSON.stringify(adminKeys.inventory(query));
}
