"use client";

import type { ReactNode } from "react";

import { Link } from "@/i18n/client/Link";

export function FooterLink({ href, children }: { href: string; children: ReactNode }) {
  return (
    <Link
      href={href}
      className="group/fl inline-block rounded-xs text-[0.9375rem] text-ink-muted transition-[color,translate] duration-(--motion-fast) ease-page hover:translate-x-[3px] hover:text-ink focus-visible:translate-x-[3px] focus-visible:text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-lime pointer-coarse:py-1.5"
    >
      <span className="relative">
        {children}
        <span
          aria-hidden
          className="absolute inset-x-0 -bottom-0.5 h-px origin-left scale-x-0 bg-current transition-transform duration-(--motion-fast) ease-page group-hover/fl:scale-x-100 group-focus-visible/fl:scale-x-100"
        />
      </span>
    </Link>
  );
}
