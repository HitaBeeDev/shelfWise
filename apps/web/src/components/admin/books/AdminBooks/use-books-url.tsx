"use client";

import { useRouter, useSearchParams } from "next/navigation";

import { routes } from "@/lib/routes";

export const ACTIVE = ["all", "true", "false"] as const;

export type Active = (typeof ACTIVE)[number];

/** `?q=…&active=false&page=2`, so a filtered list can be bookmarked. */
export function useBooksUrl() {
  const router = useRouter();
  const params = useSearchParams();
  const page = Number(params.get("page"));
  const activeParam = params.get("active");
  const view = {
    q: params.get("q")?.trim() || undefined,
    active: (ACTIVE as readonly string[]).includes(activeParam ?? "")
      ? (activeParam as Active)
      : "all",
    page: Number.isInteger(page) && page > 0 ? page : 1,
  };
  const href = (changes: Partial<Record<"q" | "active" | "page", string | undefined>>) => {
    const next = new URLSearchParams(params);
    for (const [k, v] of Object.entries(changes)) {
      if (!v || (k === "active" && v === "all") || (k === "page" && v === "1")) next.delete(k);
      else next.set(k, v);
    }
    if (!("page" in changes)) next.delete("page");
    const s = next.toString();
    return s ? `${routes.admin.books()}?${s}` : routes.admin.books();
  };
  return { view, href, set: (c: Parameters<typeof href>[0]) => router.replace(href(c)) };
}
