"use client";

import { useRouter, useSearchParams } from "next/navigation";

import { adminOrdersHref } from "@/lib/admin-order-params/admin-orders-href";
import { readAdminOrdersView } from "@/lib/admin-order-params/read-admin-orders-view";

export type Changes = Parameters<typeof adminOrdersHref>[1];

export function useOrdersUrl() {
  const router = useRouter();
  const searchParams = useSearchParams();
  return {
    view: readAdminOrdersView(searchParams),
    hrefFor: (changes: Changes) => adminOrdersHref(searchParams, changes),
    set: (changes: Changes) =>
      router.replace(adminOrdersHref(searchParams, changes), { scroll: false }),
  };
}
