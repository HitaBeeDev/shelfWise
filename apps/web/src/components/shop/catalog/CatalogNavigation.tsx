"use client";

import { useSearchParams } from "next/navigation";
import { createContext, type ReactNode, useContext, useTransition } from "react";

import { useLocalizedRouter, useShopPathname } from "@/i18n/client";
import { withParams } from "@/lib/catalog-params";
import { cn } from "@/lib/utils";

interface CatalogNavigation {
  /** Change some URL params; any change resets to page 1. */
  setParams: (changes: Record<string, string | undefined>) => void;
  isPending: boolean;
}

const Context = createContext<CatalogNavigation | null>(null);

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

export function useCatalogNavigation(): CatalogNavigation {
  const ctx = useContext(Context);
  if (!ctx) throw new Error("useCatalogNavigation must be used inside <CatalogNavigationProvider>");
  return ctx;
}

export function PendingResults({ children }: { children: ReactNode }) {
  const { isPending } = useCatalogNavigation();
  return (
    <div
      aria-busy={isPending}
      className={cn(
        "transition-opacity duration-100 motion-reduce:transition-none",
        isPending && "pointer-events-none opacity-50",
      )}
    >
      {children}
    </div>
  );
}
