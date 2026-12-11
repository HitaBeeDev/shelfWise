"use client";

import { usePathname } from "next/navigation";

import { stripLocale } from "../config/strip-locale";

/**
 * The current path without its language prefix ("/de/books" → "/books"), so shop code
 * can compare paths and build "come back here" links the same way in both languages;
 * `Link` and `useLocalizedRouter` add the prefix back.
 */
export function useShopPathname(): string {
  return stripLocale(usePathname());
}
