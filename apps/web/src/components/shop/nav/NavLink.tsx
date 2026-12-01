"use client";

import type { ReactNode } from "react";

import { Link, useShopPathname } from "@/i18n/client";
import { cn } from "@/lib/utils";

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

/** Shared with the menu buttons, so links and menus share one indicator. */
export const navItemIndicator = cn(
  "relative flex h-11 items-center rounded-xs px-2 text-[0.9375rem] font-semibold whitespace-nowrap text-ink lg:px-3",
  "focus-visible:outline-2 focus-visible:outline-ring",
  "after:absolute after:inset-x-2 after:bottom-1.5 after:h-0.5 after:origin-left after:scale-x-0 after:bg-vermilion lg:after:inset-x-3",
  "after:transition-transform after:duration-200 after:ease-[cubic-bezier(0.22,1,0.36,1)]",
  "hover:after:scale-x-100 aria-expanded:after:scale-x-100 aria-[current=page]:after:scale-x-100",
);
