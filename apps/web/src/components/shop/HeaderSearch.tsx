"use client";

import { usePathname, useSearchParams } from "next/navigation";

import { SearchBar } from "./SearchBar";

/** The header's compact search. Hidden on the home page, which has the big one. */
export function HeaderSearch({ className }: { className?: string }) {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  if (pathname === "/") return null;
  // On /search, keep the query in the box so it can be refined.
  const q = pathname === "/search" ? (searchParams.get("q") ?? undefined) : undefined;
  return <SearchBar key={q} defaultValue={q} className={className} />;
}
