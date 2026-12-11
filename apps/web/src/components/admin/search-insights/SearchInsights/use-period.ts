"use client";

import { useRouter, useSearchParams } from "next/navigation";

import { routes } from "@/lib/routes";

import { PERIODS } from "./SearchInsights.constants";

export function usePeriod() {
  const router = useRouter();
  const params = useSearchParams();
  const raw = Number(params.get("days"));
  const days = (PERIODS as readonly number[]).includes(raw) ? raw : 30;
  return {
    days,
    setDays: (d: number) =>
      router.replace(
        d === 30 ? routes.admin.searchInsights() : `${routes.admin.searchInsights()}?days=${d}`,
        { scroll: false },
      ),
  };
}
