"use client";

import type { ReactNode } from "react";

import { Link, useShopPathname } from "@/i18n/client";

import { navItemIndicator } from "./nav-styles";

/**
 * A top-level header link with the masthead's indicator: a vermilion bar that draws in
 * from the left on hover and stays under the section you are in (aria-current).
 */
export function NavLink({ href, children }: { href: string; children: ReactNode }) {
  const pathname = useShopPathname();
  const current = pathname === href || pathname.startsWith(`${href}/`);
  return (
    <Link href={href} aria-current={current ? "page" : undefined} className={navItemIndicator}>
      {children}
    </Link>
  );
}
