"use client";

import { useSearchParams } from "next/navigation";
import { type ReactNode, useTransition } from "react";

import { useLocalizedRouter } from "@/i18n/client/use-localized-router";
import { useShopPathname } from "@/i18n/client/use-shop-pathname";
import { withParams } from "@/lib/catalog-params/with-params";

import { Context } from "./CatalogNavigation.constants";

/**
 * One shared transition, so the current results stay visible but dimmed while the next
 * page renders instead of flashing back to a skeleton.
 */
export function CatalogNavigationProvider({ children }: { children: ReactNode }) {
  const router = useLocalizedRouter();
  const pathname = useShopPathname();
  const searchParams = useSearchParams();
  const [isPending, startTransition] = useTransition();

  const setParams = (changes: Record<string, string | undefined>) => {
    const href = withParams(pathname, searchParams, { ...changes, page: undefined });
    startTransition(() => router.replace(href, { scroll: false }));
  };

  return <Context value={{ setParams, isPending }}>{children}</Context>;
}
