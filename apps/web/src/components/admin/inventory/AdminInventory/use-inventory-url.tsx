"use client";

import { useRouter, useSearchParams } from "next/navigation";

import { routes } from "@/lib/routes";

import { Query } from "./AdminInventory.types";

export const PAGE_SIZE = 25;

export function useInventoryUrl() {
  const router = useRouter();
  const params = useSearchParams();
  const page = Number(params.get("page"));
  const query: Query = {
    lowStockOnly: params.get("low") === "1" ? "true" : "false",
    page: Number.isInteger(page) && page > 0 ? page : 1,
    limit: PAGE_SIZE,
  };
  const href = (changes: { low?: boolean; page?: number }) => {
    const low = changes.low ?? query.lowStockOnly === "true";
    const p = "low" in changes ? 1 : (changes.page ?? query.page);
    return routes.admin.inventory({ lowOnly: low, page: p });
  };
  return { query, href, go: (c: Parameters<typeof href>[0]) => router.replace(href(c)) };
}
