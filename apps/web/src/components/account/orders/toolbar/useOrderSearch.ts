"use client";

import { useEffect, useState } from "react";

import type { OrderFilters } from "@/lib/order-filters/order-filters.types";
import { useDebounced } from "@/lib/use-debounced";

/** The search field keeps its text and focus while the debounced URL follows. */
export function useOrderSearch(filters: OrderFilters, go: (next: OrderFilters) => void) {
  const [q, setQ] = useState(filters.q ?? "");
  const debounced = useDebounced(q.trim(), 350);

  useEffect(() => {
    if (debounced !== (filters.q ?? "")) go({ ...filters, q: debounced || undefined });
    // Only the typed text drives this; the other filters come from the URL.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [debounced]);

  return { q, setQ };
}
