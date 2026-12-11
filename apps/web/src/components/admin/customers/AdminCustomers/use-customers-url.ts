"use client";

import { useRouter, useSearchParams } from "next/navigation";

import { routes } from "@/lib/routes";

export const PAGE_SIZE = 25;

export function useCustomersUrl() {
  const router = useRouter();
  const params = useSearchParams();
  const page = Number(params.get("page"));
  const query = {
    q: params.get("q")?.trim() || undefined,
    page: Number.isInteger(page) && page > 0 ? page : 1,
    limit: PAGE_SIZE,
  };
  const href = ({ q = query.q, page: p }: { q?: string; page?: number }) => {
    const next = new URLSearchParams();
    if (q) next.set("q", q);
    if (p && p > 1) next.set("page", String(p));
    const s = next.toString();
    return s ? `${routes.admin.customers()}?${s}` : routes.admin.customers();
  };
  return { query, href, setQ: (q?: string) => router.replace(href({ q })) };
}
