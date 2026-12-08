"use client";

import type { ReactNode } from "react";

import { Link, useShopPathname } from "@/i18n/client";

import { navItemIndicator } from "./nav-styles";

export function NavLink({ href, children }: { href: string; children: ReactNode }) {
  const pathname = useShopPathname();
  const current = pathname === href || pathname.startsWith(`${href}/`);
  return (
    <Link href={href} aria-current={current ? "page" : undefined} className={navItemIndicator}>
      {children}
    </Link>
  );
}
