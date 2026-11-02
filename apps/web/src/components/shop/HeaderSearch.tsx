"use client";

import { usePathname } from "next/navigation";

import { SearchBar } from "./SearchBar";

/** The header's compact search. Hidden on home and /search, which have their own big one. */
export function HeaderSearch({ className }: { className?: string }) {
  const pathname = usePathname();
  if (pathname === "/" || pathname === "/search") return null;
  return <SearchBar className={className} />;
}
