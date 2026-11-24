"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";

import { routes } from "@/lib/routes";
import { cn } from "@/lib/utils";

const icon = (d: string) => (
  <svg aria-hidden viewBox="0 0 20 20" className="size-4 shrink-0">
    <path
      d={d}
      fill="none"
      stroke="currentColor"
      strokeWidth="1.6"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </svg>
);

const SECTIONS: { href: string; label: string; icon: ReactNode; exact?: boolean }[] = [
  {
    href: routes.admin.dashboard(),
    label: "Dashboard",
    icon: icon("M3 10h5V3H3v7Zm9 7h5v-7h-5v7ZM3 17h5v-4H3v4ZM12 3v4h5V3h-5Z"),
    exact: true,
  },
  {
    href: routes.admin.orders(),
    label: "Orders",
    icon: icon("M4 4h12l-1 12H5L4 4Zm3 0V3h6v1M7 8h6M7 11h4"),
  },
  {
    href: routes.admin.books(),
    label: "Books",
    icon: icon(
      "M4 4.5A1.5 1.5 0 0 1 5.5 3H16v12H5.5A1.5 1.5 0 0 0 4 16.5v-12ZM4 16.5A1.5 1.5 0 0 0 5.5 18H16",
    ),
  },
  {
    href: routes.admin.authors(),
    label: "Authors",
    icon: icon("M10 10a3 3 0 1 0 0-6 3 3 0 0 0 0 6Zm-6 7a6 6 0 0 1 12 0"),
  },
  {
    href: routes.admin.inventory(),
    label: "Inventory",
    icon: icon("M3 7l7-4 7 4v8l-7 4-7-4V7Zm0 0 7 4 7-4M10 11v8"),
  },
  {
    href: routes.admin.customers(),
    label: "Customers",
    icon: icon(
      "M7 9a3 3 0 1 0 0-6 3 3 0 0 0 0 6Zm-5 8a5 5 0 0 1 10 0m2-8a2.5 2.5 0 1 0 0-5M15 17h3a4 4 0 0 0-4-4",
    ),
  },
  {
    href: routes.admin.collections(),
    label: "Collections",
    icon: icon("M3 4h4v12H3V4Zm5 0h4v12H8V4Zm5.5.5 3.5 1-3 11-3.5-1 3-11Z"),
  },
  {
    href: routes.admin.specialOrders(),
    label: "Special orders",
    icon: icon("M5 3h10v14l-5-3-5 3V3Zm3 4h4M8 10h4"),
  },
  {
    href: routes.admin.returns(),
    label: "Returns",
    icon: icon("M7 4 3 8l4 4M3 8h9a5 5 0 0 1 0 10H9"),
  },
  {
    href: routes.admin.support(),
    label: "Support",
    icon: icon("M4 5h12v8H8l-4 3V5Z"),
  },
  {
    href: routes.admin.searchInsights(),
    label: "Search insights",
    icon: icon("M9 15a6 6 0 1 0 0-12 6 6 0 0 0 0 12Zm4.5-1.5L17 17M6 10l2-2 2 2 2-3"),
  },
];

/** The admin sections. `onNavigate` closes the mobile drawer after a choice. */
export function AdminNav({ onNavigate }: { onNavigate?: () => void }) {
  const pathname = usePathname();
  return (
    <nav aria-label="Admin" className="grid gap-0.5">
      {SECTIONS.map((section) => {
        const active = section.exact
          ? pathname === section.href
          : pathname.startsWith(section.href);
        return (
          <Link
            key={section.href}
            href={section.href}
            onClick={onNavigate}
            aria-current={active ? "page" : undefined}
            className={cn(
              "flex items-center gap-3 rounded-sm px-3 py-2 text-sm text-ink-muted hover:bg-surface-sunken hover:text-ink",
              "focus-visible:outline-2 focus-visible:outline-ring",
              "aria-[current=page]:bg-ink aria-[current=page]:text-paper",
            )}
          >
            {section.icon}
            {section.label}
          </Link>
        );
      })}
    </nav>
  );
}
