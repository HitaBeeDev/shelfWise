"use client";

import Link from "next/link";

import { routes } from "@/lib/routes";

export function Brand() {
  return (
    <Link
      href={routes.admin.dashboard()}
      className="flex items-baseline gap-2 rounded-sm focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ring"
    >
      <span className="font-serif text-xl font-semibold tracking-tight text-ink">Shelfwise</span>
      <span className="text-xs font-semibold tracking-wider text-accent uppercase">Admin</span>
    </Link>
  );
}
